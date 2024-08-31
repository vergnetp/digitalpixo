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

@router.post("/email/send",tags=["email"])
def send_email(email: Email): 
    try:
        logger.log(str(email))
        emailer.send_email(subject=email.subject, text='From: {0}\nName: {1}\nMessage: {2}'.format(email.email,  email.name if email.name else email.email, email.message), recipients=app.config.get_support_emails()) 
        return 'Message sent'
    except Exception as e:
        logger.logError(e)
        return HTTPException(500, "An internal error occured. Please try again later.")

