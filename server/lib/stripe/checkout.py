import lib.stripe.config as config
from lib.errors import TrackError

def create_checkout_session(price_id, quantity=1, customer_id=None, customer_email=None, shipping_countries=None, domain="http://localhost:3000"):
    """
    Create new Checkout Session for the order
    For full details see https://stripe.com/docs/api/checkout/sessions/create

    Args:
        price_id (str): The stripe price id
        quantity (int, optional): The quantity of items to buy. Defaults to 1.
        customer_id (str, optional): The stripe customer id if customer exist. Defaults to None.
        customer_email (str, optional): The customer email if known. Defaults to None.
        shipping_countries ([str], optional): if set, will collect shipping address for those countries (e.g. ['FR','GB']). If not, no address collected
        List of iso countries: https://en.wikipedia.org/wiki/ISO_3166-1_alpha-2

    Returns:
        The session object 
        {id,amount_total,created:1679600215,currency:'usd',customer:{},customer_email:'',payment_status:'paid/unpaid'...}
    """
    try:
        stripe = config.get_stripe()
        checkout = stripe.checkout.Session.create(
                    success_url = domain + '/success?session_id={CHECKOUT_SESSION_ID}',
                    cancel_url = domain + '/#pricing',
                    mode = 'payment',
                    customer = customer_id,
                    customer_email = customer_email,
                    customer_creation = 'always',
                    automatic_tax = {'enabled': True},
                    shipping_address_collection = None if shipping_countries is None else {'allowed_countries': shipping_countries},
                    line_items = [{
                        'price': price_id,
                        'quantity': quantity,
                    }]
                )
        return checkout
    except Exception as e:
        raise TrackError(e)

def get_checkout_session(id):
    """
    Retrieve the stripe session object

    Args:
        id (str): The stripe session id

    Returns:
        The session json
        {id,amount_total,created:1679600215,currency:'usd',customer:{},customer_email:'',payment_status:'paid/unpaid'...}
    """
    try:
        stripe = config.get_stripe()
        return stripe.checkout.Session.retrieve(id)
    except Exception as e:
        raise TrackError(e)

def get_checkout_sessions():
    """
    Retruns the list of checkout sessions saved in Stripe
    """
    try:
        stripe = config.get_stripe()
        return stripe.checkout.Session.list()
    except Exception as e:
        raise TrackError(e)
