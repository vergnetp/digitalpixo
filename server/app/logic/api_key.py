import uuid
import threading
import app.model as model
import app.config as config
import lib.utils as utils
import lib.stripe as stripe
import lib.email as emailer
import lib.log as logger
from lib.errors import Error, ApiKeyError
from app.logic.errors import log_error
import app.config

mock_nb = 1000
lock = threading.Lock()

def _get_key_info(api_key: str, decrement: bool=True, increment: bool=False):
    if api_key == app.config.get_admin_token():
        global mock_nb
        if decrement:
            mock_nb = max(0, mock_nb - 1)
        if increment:
            mock_nb += 1        
        return {'remaining_credits': mock_nb, 'email': 'vergnetp@yahoo.fr'}
    
    # Use a context manager to automatically acquire and release the lock
    with lock:
        try:           
            store = config.get_store()
            order = store.get_entity_by(store.order, {'api_key': api_key}, exception_safe=False)

            if order is None:
                raise ApiKeyError(f'This api key does not exist: {api_key}', "A key needs to be purchased")

            rem = int(order.get('remaining_uses', 0))
            if rem == 0 and decrement:
                raise ApiKeyError(f'This Key has been fully used: {api_key}', "A new key needs to be purchased.")

            # Adjust remaining uses if needed
            if decrement:
                rem = max(0, rem - 1)
            if increment:
                rem += 1

            order['remaining_uses'] = rem
            if decrement or increment:
                store.save_entity(store.order, order)

        except Exception as e:
            # Raise your custom error if necessary
            err = Error(e)
            raise err        

    return {'remaining_credits': rem, 'email': order.get('customer_email', None)}


def get_remaining_credits(api_key: str):
    """
    Returns the number of times the key can still be used.

    Args:
        api_key (str): the api key

    Raises:
        Error: Any connection or internal error   
        ApiKeyError: the key does not exist or no credit allocated for the api key anymore   
    """    
    return _get_key_info(api_key, decrement=False, increment=False)

def use_key(api_key: str):
    """
    Decrement the number of times the key can still be used and returns the remaing limit.

    Args:
        api_key (str): the api key

    Raises:
        Error: Any connection or internal error   
        ApiKeyError: the key does not exist or no credit allocated for the api key anymore
    """    
    return _get_key_info(api_key, decrement=True, increment=False)

def refund_credit(api_key: str):
    """
    Increment the number of times the key can still be used and returns the remaing limit.

    Args:
        api_key (str): the api key

    Raises:
        Error: Any connection or internal error   
        ApiKeyError: the key does not exist or no credit allocated for the api key anymore
    """    
    return _get_key_info(api_key, decrement=False, increment=True)
    
def process_order(order):
    """
    Add the api_key to the order.
    If the order has a customer_email field, send the api_key and a link to the instructions part of the website.

    EXCEPTION SAFE

    Args:
        order (dict): The order object (actually as a dictionary)        
    """
    def background_task(order):
        logger.debug('Trying to send email about the order to the customer')
        email = order.get('customer_email', None)
        name= email
        if email is None:
            customer_id = order.get('customer_id', None)
            if customer_id is not None:                
                try:
                    customer = stripe.get_customer(customer_id) 
                except:
                    pass                    
                if customer is not None:
                    email = customer.get('email', None)
                    name = customer.get('name', None) 
                    if name is None or name == '':
                        name = email     
        if email is not None:            
            subject = 'Your order with DigitalPixo'
            text = """Dear {name},\n\n
            Thank you for choosing DigitalPixo.\n\n
            We're delighted to have you with us and excited for you to experience your new product.\n\n
            Your API Key: {api_key}\n\n
            You can read the <a href="{domain}/instructions">instructions</a> or <a href="{domain}/trial?key={api_key}">try it online</a> . If you have any questions, feel free to contact our friendly support team.\n\n
            We hope you enjoy translating with us!\n\n
            Warm regards,\n\n
            The DigitalPixo Team\n""".format(name=name, api_key=api_key, domain=config.get_website_domain())
            html = None
            try:
                with open(utils.build_path(utils.get_levels_up(__file__, 2), 'config', 'thank_you_email.html')) as f:
                    html = f.read()
                    html = html.replace('[name]',name).replace('[api_key]', api_key).replace('[domain]', config.get_website_domain())
            except:
                pass
            try:
                emailer.send_email(subject, text=text, html=html, recipients=[email])
                emailer.send_email('An order was made', text=text, html=html, recipients=config.get_support_emails()) 
            except Exception as e:
                try:
                    logger.error(Error(e, 'Could not send the email with the key to the customer', 'Please send it manually, for order {0}'.format(order.get('id','unknown'))))
                except:
                    pass
        else:
            logger.error(Error(None, 'No email found for this customer', 'Please check Stripe and try and send it manually, for order {0}'.format(order.get('id','unknown'))))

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
            p_id = order.get('product_id', None)
            if p_id is None:
                raise Error(None, "There is no 'product_id' key in:\n{0}".format(order) )
            product = store.get_entity(store.product, p_id, exception_safe=False)
            nb_uses = product.get('number_uses', None)
            if nb_uses is None:
                raise Error(None, "There is no 'number_uses' key in:\n{0}".format(product))           
            order['remaining_uses'] = nb_uses
            thread = threading.Thread(target=background_task, args=[order])
            thread.start()
        except Exception as e:
            raise Error(e, 'Cannot process order')        
