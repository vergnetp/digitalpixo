import threading, uuid
import lib.stripe as stripe
import lib.log as logger
import lib.email as emailer
import app.config as config
from lib.errors import Error, TrackError, ApiKeyError
from app.logic.errors import log_error

_store = None
def get_store():
    global _store
    if _store is None:
        _store = config.get_store() 
    return _store 
 
def _stripe_order_to_dic(checkout):
    order={
                'id':checkout.id,
                'amount_total':checkout.amount_total,
                'created':checkout.created,
                'currency':checkout.currency,
                'customer_id':checkout.customer,
                'customer_email':checkout.customer_email,
                'payment_status':checkout.payment_status,
                'shipping_address_collection':checkout.shipping_address_collection,
                'shipping_details':checkout.shipping_details,
                'status':checkout.status,
                'subscription_id':checkout.subscription,
                'amount_tax':checkout.total_details.amount_tax
    }
    return order

def create_checkout(price_nickname, quantity=1, customer_id=None, customer_email=None, shipping_countries=None):
    """
    Create a checkout_session object in Stripe and an order object in the app store.
    Then return the url of the Stripe checkout page, where customer can fill payment details.

    Args:
        price_nickname (str): The price nickname (e.g. 'Business Pack')
        quantity (int, optional): The order quantity. Defaults to 1.
        customer_id (str, optional): The Stripe customer id if known (would pre-fill some info on the checkout page). Defaults to None.
        customer_email (str, optional): The customer email if known (would pre-fill some info on the checkout page). Defaults to None.
        shipping_countries (list[str], optional): The list of countries you can ship products to. Would add a delivery address form to the page. Defaults to None.

    Returns:
        (str,str): The url of the Stripe checkout page and the order id
    """
    def background_task(checkout): 
        try:            
            #global store
            store = config.get_store()
            if config.test_error():
                raise Exception('TEST: Cannot save created order in app store')  
            store.save_order(checkout)
            logger.info('Order {0} saved in store by the background task'.format(checkout.get('id', None)))
        except Exception as e:            
            err = Error(e, 'INCONSISTENT STATE: While creating the order, in the background_task, could not save order {0} in the app store\n'.format(checkout.get('id', None)), 'If it is paid, please process/create it manually', True)           
            log_error(err, 'CRITICAL- Cannot save order {0}'.format(checkout.get('id', None)))  
    try:
        try: 
            logger.debug('START')
            logger.info('Creating an order of {0} "{1}"'.format(quantity, price_nickname))
            store = get_store()
            logger.debug('Store created')        
            if config.test_error():
                raise Exception('TEST: Cannot log')
            price = store.get_price_by_nickname(price_nickname)            
            logger.debug('Price retrieved from Store')
            if price is None or price.get('id', None) is None:
                raise Error(None, 'In Store, cannot find a price for this nickname: {0}. Aborting the checkout.'.format(price_nickname), 'Nothing to do except check why this nick_name was not found')
            price_id = price.get('id', None)
            if config.test_error():
                raise Exception('TEST: Cannot create Stripe order')            
            checkout = stripe.create_checkout_session(price_id, quantity, customer_id, customer_email, shipping_countries, config.get_website_domain())
            logger.debug('Order created in Stripe')
            logger.info('Order created in Stripe')            
            url = checkout.get('url', None)
            order = _stripe_order_to_dic(checkout)            
            order['product_id'] = price.get('product', None) 
            #background_task(order)           
            thread = threading.Thread(target=background_task, args=[order])
            thread.start()
            logger.debug('END') 
            return (url, checkout.id)           
        except Error:          
            raise
        except Exception as e:            
            raise Error(e, "Error while creating the checkout", action="Nothing to do, the customer will not be charged")
    except Error as e:        
        log_error(e)
        raise

def finalize_order(order_id, process_order=None):
    """
    To be called once the customer paid (as proven in the Stripe order object).
    It saves the updated order object and the Stripe customer in the app store.
    If the order is not paid yet, the above is not performed but an Exception is raised.

    Args:
        order_id (str): The order id
        process_order (func, optional): A function that takes the order object and returns it (possibly modified). It can send emails, add an appointment in a calendar, add an api key to the order object etc. Defaults to None.
    Returns:
        The order dictionary
    """
    def background_task(customer_id, order):
            try:
                order_id = order.get('id', None)                
                #global store
                store = config.get_store()
                if config.test_error():
                    raise Exception('TEST: Cannot save final order in app store')
                store.save_order(order)
                logger.debug('order saved by background_task')
            except Exception as e:
                msg = 'INCONSISTENT STATE: While finalizing the order, the background_task could not save Stripe order {0} in the app store'.format(order_id)
                err = Error(e, msg, action='Process the order manually or offer a refund to the customer', critical=True)            
                log_error(err, 'CRITICAL - Cannot save order {0}'.format(order_id))
            if customer_id is not None:                
                try:
                    customer = stripe.get_customer(customer_id)
                except:
                    pass
                try:
                    if customer is not None:
                        if config.test_error():
                            raise Exception('TEST: Cannot save customer in app store')
                        store.save_customer(customer)
                except Exception as e:
                    err = Error(e,'INCONSISTENT STATE: While finalizing the order, could not save Stripe customer {0} in the app store'.format(customer_id),'Not crucial, but better to copy and save the customer from Stripe to the Store')
                    log_error(err)

    try:
        store = get_store()
        if config.test_error():
            raise Exception('TEST: Cannot log') 
        try: 
            logger.info('Finalizing order {0}'.format(order_id))
        except:
            pass
        if config.test_error():
            raise Exception('TEST: Cannot retrieve order from Stripe')
        
        order = store.get_order(order_id)
        #print('---------')
        #print(order)           
        if str(order.get('finalized', False)) == 'True':                
            return order
        
        try: 
            checkout = stripe.get_checkout_session(order_id)
        except Exception as e:
            raise Error(None, "Cannot retrieve the order from Stripe and therefore cannot finalize it.", action="Check for order {0} in Stripe and potentially issue a refund".format(order_id), critical=True)
        if config.test_error():
            raise Exception('TEST: The order was not paid, cannot finalize it.')
        if checkout.get('payment_status', None) is None or checkout['payment_status'] != 'paid':        
            raise Error(None, 'The order was not paid, cannot finalize it.', action='Expire the order manually in Stripe. Order id: {0}'.format(order_id),critical=False)    
        try:
            stripe_order = _stripe_order_to_dic(checkout)
            order.update(stripe_order)
            #print('#######')
            #print(order)
            if process_order is not None:
                process_order(order, store) 
        except Exception as e:
            msg = 'While finalizing the order, could not process order {0}'.format(order_id)
            err = Error(e, msg, action='Process the order manually or offer a refund to the customer', critical=True)            
            raise err     
        order['finalized'] = True   
        customer_id = order.get('customer_id', None)
        #background_task(customer_id, order)
        thread = threading.Thread(target=background_task, args=[customer_id, order])
        thread.start()
        return order
    except Exception as e:
        err = Error(e, "Error while finalizing order {0}".format(order_id), action="Check the inner error")
        log_error(err)
        raise err
    
def create_trial(price_nickname, customer_id=None, customer_email=None, process_order=None):
    try:      
        order = {
            'id': str(uuid.uuid4()),
            'customer_id': customer_id,
            'customer_email': customer_email,
            'total_amount': 0         
        }
        store = get_store()
        price = store.get_price_by_nickname(price_nickname)
        product_id = price_nickname.replace(' ', '_')
        orders = store.get_orders(f'customer_email="{customer_email}" and product_id="{product_id}"')
        if len(orders) > 0:
            raise ApiKeyError('You already used your free trial.')
        product_id = price.get('product')
        order['product_id'] = product_id
        if process_order is not None:
            process_order(order, store)
        store.save_order(order)
        return f"An email has been sent to {customer_email}"
    except ApiKeyError as e:
        raise e
    except Exception as e:
        err = Error(e)
        log_error(err)
        raise err

        
    
