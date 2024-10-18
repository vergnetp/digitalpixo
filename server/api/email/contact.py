from typing import Union
from fastapi import HTTPException
from pydantic import BaseModel
import lib.log as logger
import lib.email as emailer
import app.config

from fastapi import APIRouter

router = APIRouter()

class Email(BaseModel):
    subject: str=None
    message:str
    name: str=None
    email: str
    text_only: bool=False

@router.post("/email/send",tags=["email"])
def send_email(email: Email): 
    emailer.send_email(subject=email.subject, text='From: {0}\nName: {1}\nMessage: {2}'.format(email.email,  email.name if email.name else email.email, email.message), recipients=app.config.get_support_emails()) 
    return 'Message sent'
   
@router.post("/email/send_to",tags=["email"])
def send_email_to(email: Email):
    if email.text_only:
        emailer.send_email(recipients=[email.email], subject=email.subject, text=email.message)
    else:        
        emailer.send_email(recipients=[email.email], subject=email.subject, html=email.message) 
    return 'Message sent'

