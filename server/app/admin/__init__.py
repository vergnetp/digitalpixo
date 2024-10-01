import json, os, time
import lib.stripe as stripe
import lib.utils as utils
import lib.internet as internet
import lib.log as logger
import app.config as config
from lib.errors import Error, TrackError


def check_systems():
    try:
        external_deps = config.get_external_dependencies()
        all_good = True
        for external_dep in external_deps:
            status = internet.check_status(external_dep)
            logger.debug('{0}: {1}'.format(external_dep, status))
            if status != 'OK':
                all_good = False
        return all_good
    except Exception as e:
        logger.debug(Error(e))

@utils.profiled_function(True)
def get_log(token, date):    
    if not config.get_admin_token() == token:
        raise Exception("Unauthorized admin action. {0} is not correct.".format(token))
    #todel
    #store = config.get_store()
    #store.launch_save_entity('requests',{'id':'todel'})
    return logger.get_log_path()
    
   
def delete_app(token):
    """
    TO BE CALLED BY A DEVELOPER

    This help function is mainly here for testing purposes.
    It completely clear the app store.
    The developer should also clear the data in Stripe (only possible in test mode) by clicking on "Delete all test data..." in https://dashboard.stripe.com/test/developers

    However, this function also try to delete or archive what is possible in Stipe.

    NB. As soon as a product is used in an order, lots of object cannot be deleted or even sometimes archived.
    """
    try:
        if not config.get_admin_token() == token:
            raise Exception("Unauthorized admin action. {0} is not correct.".format(token))
        store = config.get_store()
        store.clear_all()
        return
        obs = stripe.get_customers()
        for ob in obs:
            logger.debug('deleting customer {0}'.format(ob.id))
            stripe.delete_customer(ob)
        obs = stripe.get_products()
        for ob in obs:
            new_ob={'id':ob.id,'default_price':''}        
            logger.debug('removing default price for product  {0}'.format(ob.id))
            stripe.save_product(new_ob)        
        obs = stripe.get_prices()
        for ob in obs:
            ob['active'] = False
            logger.debug('archiving price {0}'.format(ob.id))
            stripe.save_price(ob)        
        obs = stripe.get_products()
        for ob in obs:
            try:
                logger.debug('deleting product  {0}'.format(ob.id))
                stripe.delete_product(ob)
            except Exception as e:
                logger.debug(e)
    except Exception as e:        
        raise Error(e)

def prepare_app(token, save_in_stripe=True):
    """
    TO BE CALLED BY A DEVELOPER

    This help function is mainly here for testing purposes.
    You probably need to call delete_app() first, to work on a clean state.

    This function will retrieve ../../../config/products.json and ../../../config/prices.json and save the "data" (list of objects) into the app store.

    It will also save those in Stripe by default.

    In case of an error, stop the function and leaves everything in an inconsistent state -> need Developper to clean up/retry

    Args:
        save_in_stripe (bool, optional): Wether to save the objects in Stripe as well. Defaults to True.
    """  
    try:  
        if not config.get_admin_token() == token:
            raise Exception("Unauthorized admin action. {0} is not correct.".format(token))
        def get_json(file_name):
            root = utils.get_levels_up(__file__, 4)
            return utils.build_path(root, 'config', file_name)
        store = config.get_store()     
        with open(get_json('products.json')) as f:
            js = json.load(f)           
            for product in js['data']:
                if save_in_stripe:
                    stripe_product = stripe.save_product(product)                        
                print('saving product: {0}'.format(product['name']))                
                store.save_entity(store.product, product)
        with open(get_json('prices.json')) as f:
            js = json.load(f)
            for price in js['data']:                    
                stripe_price = stripe.save_price(price)
                price['id'] = stripe_price.get('id', None)
                print('saving price: {0}'.format(price['nickname']))
                store.save_entity(store.price, price)    
    except Exception as e:        
        raise Error(e)

def check_resources_folder():
    try:
        resources = utils.build_path(utils.get_root(), 'server', 'resources')
        files = utils.build_path(utils.get_root(), 'server', 'resources', 'files')
        images = utils.build_path(utils.get_root(), 'server', 'resources', 'images')
        databases = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'databases')
        logs = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'logs')
        dev = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'databases', 'dev')
        test = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'databases', 'test')
        uat = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'databases', 'uat')
        prod = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'databases', 'prod')
        folders = [resources, files, images, databases, logs, dev, test, uat, prod]
        if not os.path.exists(resources):
            for folder in folders:
                os.mkdir(folder)        
    except Exception as e:        
        raise TrackError(e)
    
check_resources_folder()
check_systems()