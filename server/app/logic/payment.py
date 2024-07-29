import lib.stripe as stripe
import lib.log as logger
import lib.email as emailer
import app.config as config
from lib.errors import Error, TrackError


def _get_price_by_nickname(price_nickname:str):
    """
    Return the price object of the first active price found with the nickname (or None)          
    ExCEPTION SAFE

    Args:
        price_nickname (str): The nickname of the price
    """
    try:
        prices = stripe.get_prices(active=True)    
        price = next((x for x in prices if x['nickname'] == price_nickname), None)   
        return price
    except:
        return None

def create_checkout(price_nickname, quantity=1, customer_id=None, customer_email=None, shipping_countries=None):
    """
    Create a checkout_session object in Stripe and an order object in the app store.
    Then return the url of the Stripe checkout page, where customer can fill payment details.

    Args:
        price_nickname (str): The price nickname (e.g. 'Business Pack')
        quantity (int, optional): The order quantity. Defaults to 1.
        customer_id (str, optional): The Stripe customer id if known (would pre-fill some info on the checkout page). Defaults to None.
        customer_email (str, optional): The customer email if known (would pre-fill some info on the checkout page). Defaults to None.
        shipping_countries (lits[str], optional): The list of countries you can ship products to. Would add a delivery address form to the page. Defaults to None.

    Returns:
        (str,str): The url of the Stripe checkout page and the order id
    """    
    try:
        try:           
            if config.test_error():
                raise Exception('TEST: Cannot log')            
            logger.log('Creating an order of {0} "{1}"'.format(quantity, price_nickname))            
            price = _get_price_by_nickname(price_nickname)            
            if config.test_error():
                raise Exception('TEST: In Stripe, cannot find a price for this nickname: {0}'.format(price_nickname))
            if price is None or price.get('id', None) is None:
                raise Exception('In Stripe, cannot find a price for this nickname: {0}. Aborting the checkout.'.format(price_nickname))
            price_id = price.get('id', None)
            if config.test_error():
                raise Exception('TEST: Cannot create Stripe order')            
            checkout = stripe.create_checkout_session(price_id, quantity, customer_id, customer_email, shipping_countries, config.get_website_domain())
            checkout_id = checkout.get('id', None) 
            url = checkout.get('url', None)
            checkout['api_key'] = None
            # check for None
            try:
                if config.test_error():
                    raise Exception('TEST: Cannot save created order in app store')
                with config.get_store() as store:
                    store.save_order(checkout)
            except Exception as e:
                msg = 'INCONSISTENT STATE: While creating the order, could not save Stripe order {0} in the app store'.format(checkout_id)
                raise Error(e, msg, 'Nothing to do as the order in Stripe will expire on its own - customer will not be charged', True)
            return (url, checkout_id)
        except Error:          
            raise
        except Exception as e:            
            raise Error(e, "Error while creating the checkout", action="Nothing to do, the customer will not be charged")
    except Error as e:        
        try:
            msg = 'Error:\n{0}\nTrace:\n{1}'.format(str(e), str(e.trace()))
        except:
            msg=str(e)
        try:
            logger.logError(msg)
        except:
            pass

        raise

def finalize_order(checkout_id, process_order=None):
    """
    To be called once the customer paid (as proven in the Stripe order object).
    It saves the updated order object and the Stripe customer in the app store.
    If the order is not paid yet, the above is not performed but an Exception is raised.

    Args:
        checkout_id (str): The order id
        process_order (func, optional): A function that takes the order object and returns it (possibly modified). It can send emails, add an appointment in a calendar, add an api key to the order object etc. Defaults to None.
    Returns:
        The order object
    """
    try:
        try:
            if config.test_error():
                raise Exception('TEST: Cannot log') 
            try: 
                logger.log('Finalizing order {0}'.format(checkout_id))
            except:
                pass
            if config.test_error():
                raise Exception('TEST: Cannot retrieve order from Stripe')
            try: 
                checkout = stripe.get_checkout_session(checkout_id)
            except Exception as e:
                raise Error(None, "Cannot retrieve the order from Stripe and therefore cannot finalize it.", action="Check for order {0} in Stripe and potentially issue a refund", critical=True)
            if config.test_error():
                raise Exception('TEST: The order was not paid, cannot finalize it.')
            if checkout.get('payment_status', None) is None or checkout['payment_status'] != 'paid':        
                raise Error(None, 'The order was not paid, cannot finalize it.', action='Expire the order manually in Stripe. Order id: {0}'.format(checkout_id),critical=True)    
            customer_id = checkout.get('customer', None)
            with config.get_store() as store:
                if customer_id is not None:
                    if config.test_error():
                        raise Exception('TEST: Cannot retrieve customer from Stripe')
                    try:
                        customer = stripe.get_customer(customer_id)
                    except:
                        pass
                    try:
                        if config.test_error():
                            raise Exception('TEST: Cannot save customer in app store')
                        store.save_customer(customer)
                    except Exception as e:
                        msg = 'INCONSISTENT STATE: While finalizing the order, could not save Stripe customer {0} in the app store due to: {1}'.format(customer_id, str(e))
                        try:                
                            logger.log(msg)
                        except:
                            pass
                try:
                    if process_order is not None:
                        process_order(checkout)
                    if config.test_error():
                        raise Exception('TEST: Cannot save final order in app store')
                    store.save_order(checkout)
                except Exception as e:
                        msg = 'INCONSISTENT STATE: While finalizing the order, could not save Stripe order {0} in the app store due to: {1}'.format(checkout_id, str(e))     
                        if config.test_error():
                            raise Exception('TEST: Cannot send email to support')
                        emailer.send_email('INCONSISTENT STATE', msg, config.get_support_emails())          
                        raise Error(None, msg, action='Process the order manually or offer a refund to the customer', critical=True)
            return checkout
        except Error:
            raise
        except Exception as e:
            raise Error(e, "Error while finalizing order {0}".format(checkout_id), action="Check the inner error")
    except Error as e:
        try:
            msg = 'Error:\n{0}\nTrace:\n{1}'.format(str(e), str(e.trace()))
        except:
            msg =str(e)
        try:
            logger.logError(msg)
        except:
            pass
        try:
            emailer.send_email('Cannot process order {0}'.format(checkout_id), msg, config.get_support_emails())
        except Exception as err:
            try:
                logger.logError('Cannot send email to support due to: {0}'.format(str(err)))
            except:
                pass
        raise
