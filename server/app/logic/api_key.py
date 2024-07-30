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
    if order.get('api_key', None) is None:
        logger.debug('No api key defined yet, so will process the order {0}'.format(order.get('id', None)))
        api_key = uuid.uuid4()
        order['api_key'] = api_key       
        email = order.get('customer_email', None)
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

