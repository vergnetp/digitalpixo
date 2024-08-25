from typing import Union
from fastapi import Request, HTTPException
from pydantic import BaseModel
from fastapi.responses import FileResponse, RedirectResponse
import lib.log as logger
import app.logic.payment
import app.logic.api_key
import app.admin
from lib.errors import NoCreditError, NoApiKeyError

from fastapi import APIRouter

router = APIRouter()

class Order(BaseModel):
    quantity: int
    product_name: str
    customer_id: str=None
    customer_email: str=None  


@router.get("/api/get_remaining_credits",tags=["api"])
def dummy_use(api_key: str):    
    try:
        remaining_credits = app.logic.api_key.get_remaining_credits(api_key)
        return {"remaining_credits": remaining_credits}
    except NoApiKeyError as err: 
        print(err.description)
        raise HTTPException(status_code=500, detail=err.description)
    except NoCreditError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")


@router.post("/payment/create_trial",tags=["payment"])
def create_trial(order:Order): 
    quantity = order.quantity
    product_name = order.product_name
    customer_id = order.customer_id
    customer_email = order.customer_email
    try:
        print(customer_email)
        #app.admin.check_systems()
        order = app.logic.payment.create_trial(product_name, customer_id, customer_email, app.logic.api_key.process_order)
        return order
    except Exception as e:          
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")
    
@router.post("/payment/create_checkout",tags=["payment"])
def create_checkout(order:Order): 
    quantity = order.quantity
    product_name = order.product_name
    customer_id = order.customer_id
    customer_email = order.customer_email
    try:
        #app.admin.check_systems()
        url, order_id = app.logic.payment.create_checkout(product_name, quantity, customer_id, customer_email)
        return {"url": url, "order_id": order_id}
    except Exception as e:          
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

@router.get("/payment/finalize_order",tags=["payment"])
def finalize_order(order_id: str):  
    try:  
        order = app.logic.payment.finalize_order(order_id, app.logic.api_key.process_order)
        return order
    except:
        raise HTTPException(status_code=500, detail="An internal error occured. Please contact us to get your order or request a refund.")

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


