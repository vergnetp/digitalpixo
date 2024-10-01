import lib.stripe.config as config
import lib.log as logger
from lib.errors import TrackError

def save_product(product):
    """
    Create or update a product in Stripe.

    Args:
        product (dict): A dictionary or json object with 3 mandatory fields {currency,unit_amount_decimal,product}.
         
    Returns:
        The product json from Stripe
    """ 
    try:
        stripe = config.get_stripe()
        if get_product(product['id']) is not None:
            logger.debug('modify product {0}'.format(product['id']))
            ret = stripe.Product.modify(id=product['id'], default_price=product.get('default_price', None), name=product.get('name',None), description=product.get('description',None), images=product.get('images',[]), active=product.get('active',True))
        else:    
            logger.debug('create product')
            ret = stripe.Product.create(id=product['id'], default_price=product.get('default_price', None), name=product.get('name',None), description=product.get('description',None), images=product.get('images',[]), active=product.get('active',True))
        return ret
    except Exception as e:
        raise TrackError(e)
    
def get_product(id):
    """
    Returns the product json from Stripe, as identified by its id, or None if not found

    Args:
        id (str): The id (e.g "Gold_Pack")
    """
    try:
        stripe = config.get_stripe()  
        try:
            return stripe.Product.retrieve(id)
        except:
            return None
    except Exception as e:
        raise TrackError(e)
    
def get_products(ids:list[str]=None):
    """
    Returns the list of products saved in Stripe

    Args:
        ids (list[str], optional): if passed, filter the products based on their id
    """
    try:
        stripe = config.get_stripe() 
        return stripe.Product.list(ids=ids)
    except Exception as e:
        raise TrackError(e)
    
def delete_product(id):
    """
    Try to delete the product and returns it.
    Might not work if product was used in an order

    Args:
        id (str): The id (e.g "Gold_Pack")   
    """ 
    try:   
        stripe = config.get_stripe()
        return stripe.Product.delete(id)
    except Exception as e:
        raise TrackError(e)