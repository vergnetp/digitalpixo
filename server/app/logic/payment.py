import threading
import uuid

import lib.stripe as stripe
import lib.log as logger
import app.config as config

from lib.errors import Error, TrackError, ApiKeyError
from app.logic.errors import log_error


def _stripe_order_to_dict(checkout):
    return {
        'id': checkout.id,
        'amount_total': checkout.amount_total,
        'created': checkout.created,
        'currency': checkout.currency,
        'customer_id': checkout.customer,
        'customer_email': checkout.customer_email,
        'payment_status': checkout.payment_status,
        'shipping_address_collection': checkout.shipping_address_collection,
        'shipping_details': checkout.shipping_details,
        'status': checkout.status,
        'subscription_id': checkout.subscription,
        'amount_tax': checkout.total_details.amount_tax
    }


def _save_order_in_background(order):
    try:
        store = config.get_store()
        store.save_entity(store.order, order)
        logger.info(f"Order {order.get('id')} saved in store by the background task")
    except Exception as e:
        error_message = f"INCONSISTENT STATE: Failed to save order {order.get('id')} in app store"
        err = Error(e, error_message, 'Process the order manually if paid', critical=True)
        log_error(err, f"CRITICAL - Cannot save order {order.get('id')}")


def create_checkout(price_nickname, quantity=1, customer_id=None, customer_email=None, shipping_countries=None):
    """
    Create a Stripe checkout session and an order in the app store. Return the Stripe checkout URL and order ID.
    
    Args:
        price_nickname (str): The price nickname (e.g. 'Business Pack')
        quantity (int, optional): The order quantity. Defaults to 1.
        customer_id (str, optional): The Stripe customer id if known (would pre-fill some info on the checkout page). Defaults to None.
        customer_email (str, optional): The customer email if known (would pre-fill some info on the checkout page). Defaults to None.
        shipping_countries (list[str], optional): The list of countries you can ship products to. Would add a delivery address form to the page. Defaults to None.

    Returns:
        (str,str): The url of the Stripe checkout page and the order id
    """
    try:
        logger.info(f"Creating order for {quantity} '{price_nickname}'")
        store = config.get_store()
        price = store.get_entity_by(store.price, {'nickname': price_nickname})
        if not price or not price.get('id'):
            raise Error(None, f"Cannot find price for nickname: {price_nickname}. Checkout aborted.")

        price_id = price['id']
        checkout = stripe.create_checkout_session(
            price_id, quantity, customer_id, customer_email, shipping_countries, config.get_website_domain()
        )

        logger.info('Order created in Stripe')
        order = _stripe_order_to_dict(checkout)
        order['product_id'] = price.get('product')

        # Start background task to save order
        threading.Thread(target=_save_order_in_background, args=(order,)).start()

        return checkout.get('url'), checkout['id']

    except Error:
        raise
    except Exception as e:
        raise Error(e, "Error while creating the checkout", action="Customer will not be charged")


def finalize_order(order_id, process_order=None):
    """
    Finalizes an order after Stripe payment. Saves the order and Stripe customer in the app store.

    Args:
        order_id (str): The order id
        process_order (func, optional): A function that takes the order object and returns it (possibly modified). It can send emails, add an appointment in a calendar, add an api key to the order object etc. Defaults to None.
    
    Returns:
        The order dictionary
    """
    def _background_finalize(customer_id, order):
        try:
            store = config.get_store()
            store.save_entity(store.order, order)            
        except Exception as e:
            err_msg = f"INCONSISTENT STATE: Failed to finalize order {order.get('id','unknown')} in app store"
            err = Error(e, err_msg, action="Manually process the order or offer a refund", critical=True)
            log_error(err)

        if customer_id:
            try:
                customer = stripe.get_customer(customer_id)
                if customer:
                    store.save_entity(store.customer, customer)
            except Exception as e:
                err = Error(e, f"Failed to save Stripe customer {customer_id}", critical=False)
                log_error(err)

    try:
        store = config.get_store()
        order = store.get_entity(store.order, order_id, exception_safe=False)

        if str(order.get('finalized', False)) == 'True':
            return order

        checkout = stripe.get_checkout_session(order_id)
        if checkout.get('payment_status') != 'paid':
            raise Error(None, 'Order not paid, cannot finalize.', action=f"Expire order {order_id} in Stripe")

        stripe_order = _stripe_order_to_dict(checkout)
        order.update(stripe_order)

        if process_order:
            process_order(order)

        order['finalized'] = True
        customer_id = order.get('customer_id')

        # Finalize in background
        threading.Thread(target=_background_finalize, args=(customer_id, order)).start()

        return order

    except Exception as e:
        raise Error(e, f"Error finalizing order {order_id}", action="Check error details")


def create_trial(price_nickname, customer_id=None, customer_email=None, process_order=None):
    """
    Creates a free trial for a customer.
    """
    try:
        store = config.get_store()
        product_id = price_nickname.replace(' ', '_')
        existing_order = store.get_entity_by(store.order, {'customer_email': customer_email, 'product_id':product_id})

        if existing_order:
            return {'status':'existing','api_key':existing_order.get('api_key')}

        price = store.get_entity_by(store.price, {'nickname': price_nickname}, exception_safe=False)
        order = {
            'id': str(uuid.uuid4()),
            'customer_id': customer_id,
            'customer_email': customer_email,
            'total_amount': 0,
            'product_id': price['product']
        }

        if process_order:
            process_order(order)

        store.save_entity(store.order, order)
        return {'status' : 'new' , 'message' : "Trial created! Please check your email (including the spam folder) for further instructions."}

    except ApiKeyError as e:
        raise e
    except Exception as e:
        raise Error(e)
