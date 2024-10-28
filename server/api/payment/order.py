from typing import Union
from fastapi import Request, HTTPException
from pydantic import BaseModel
from fastapi.responses import FileResponse, RedirectResponse
import lib.log as logger
import app.logic.payment
import app.logic.api_key
import app.admin
from lib.errors import Error

from fastapi import APIRouter

router = APIRouter()

class Order(BaseModel):
    quantity: int
    product_name: str
    customer_id: str=None
    customer_email: str=None  


@router.get("/api/get_remaining_credits",tags=["api"])
def get_remaining_credits(api_key: str): 
    info = app.logic.api_key.get_remaining_credits(api_key)
    return info

"""
Creates a trial and returns a JSON response indicating the trial status.

The response format is either:
- `{"status": "new", "message": "Trial created! Please check your email (including the spam folder) for further instructions."}` for newly created trials.
- `{"status": "existing", "api_key": "<existing_api_key>"}` if the user has an existing trial or subscription.

@param order: Order - The order object containing quantity, product name, customer ID, and customer email.
@returns JSON response with trial creation status and API key if applicable.
"""
@router.post("/payment/create_trial", tags=["payment"])
def create_trial(order: Order): 
    quantity = order.quantity
    product_name = order.product_name
    customer_id = order.customer_id
    customer_email = order.customer_email    
    message = app.logic.payment.create_trial(
        product_name, 
        customer_id, 
        customer_email, 
        app.logic.api_key.process_order
    )
    return message


    
@router.post("/payment/create_checkout",tags=["payment"])
def create_checkout(order:Order): 
    quantity = order.quantity
    product_name = order.product_name
    customer_id = order.customer_id
    customer_email = order.customer_email   
    url, order_id = app.logic.payment.create_checkout(product_name, quantity, customer_id, customer_email)
    return {"url": url, "order_id": order_id}   

@router.get("/payment/finalize_order",tags=["payment"])
def finalize_order(order_id: str):  
    try:  
        order = app.logic.payment.finalize_order(order_id, app.logic.api_key.process_order)
        return order
    except Exception as e:
        raise Error(e, "An internal error occured. Please contact us to get your order or request a refund.")

# Not used. Keeping that as template if webhook is needed one day
@router.get("/payment/webhook",tags=["payment"])
def webhook(request_data: Request): 
    print(request_data)   
    """ if webhook_secret:
    # Retrieve the event by verifying the signature using the raw body and secret if webhook signing is configured.
    signature = request.headers.get('stripe-signature')
    try:
        event = stripe.Webhook.construct_event(
            payload=request.data, sig_header=signature, secret=webhook_secret)
        data = event['data']
    except Exception as e:
        return e
    # Get the type of webhook event sent - used to check the status of PaymentIntents.
    event_type = event['type']
    else:   """
    data = request_data['data']
    event_type = request_data['type']
    data_object = data['object']

    print('event ' + event_type)

    if event_type == 'checkout.session.completed':
        print('🔔 Payment succeeded!')

    return {'status': 'success'}


