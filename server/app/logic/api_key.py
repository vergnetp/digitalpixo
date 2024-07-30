import uuid
import app.model as model
import app.config as config
import lib.email as emailer
import lib.log as logger
from lib.errors import Error

def process_order(order):
    """
    Add the api_key to the order.
    If the order has a customer_email field, send the api_key and a link to the instructions part of the website.

    EXCEPTION SAFE

    Args:
        order (dict): The order object (actually as a dictionary)
    """
    order_id = order.get('id', None)
    logger.debug('processing order {0}'.format(order_id) )
    if order.get('api_key', None) is not None:
        logger.debug('The api key already exist for order {0}'.format(order_id))  
    else: 
        logger.debug('No api key defined yet, so will process the order {0}'.format(order_id))
        api_key = str(uuid.uuid4())
        try:         
            store = config.get_store()   
            order['api_key'] = api_key  
            print('1')
            print(order)          
            p_id = order.get('product_id', None)
            if p_id is None:
                raise Error(None, "There is no 'product_id' key in:\n{0}".format(order) )
            product = store.get_product(p_id) 
            print('2')
            nb_uses = product.get('number_uses', None)
            if nb_uses is None:
                raise Error(None, "There is no 'number_uses' key in:\n{0}".format(product))           
            order['remaining_uses'] = nb_uses
            print('3')
            store.save_order(order)
            print('4')
            email = order.get('customer_email', None)            
        except Exception as e:
            raise Error(e, 'Cannot process order')
        if email is not None:
            url = '{0}/instructions'.format(config.App_Config.website_domain)
            subject = 'Your order with DigitalPixo'
            body = 'Thank you for your order with DigitalPixo\n\nYour api key is {0}\n\n\To learn more about how to use it, please refer to {1}'.format(api_key, url)
            try:
                emailer.send_email(subject, body, [email])
            except Exception as e:
                try:
                    logger.logError(Error(e, 'Could not send the email with the key to the customer', 'Please send it manually, for order {0}'.format(order.get('id','unknown'))))
                except:
                    pass

