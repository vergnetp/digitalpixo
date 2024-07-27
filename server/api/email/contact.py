from typing import Union
from fastapi import HTTPException
from pydantic import BaseModel
from lib.log import log
import lib.email as emailer
import app.config

from fastapi import APIRouter

router = APIRouter()

class Email(BaseModel):
    subject: str
    message:str
    name: str
    email: str

@router.post("/email/send",tags=["email"])
def send_email(email: Email): 
    try:
        log(str(email))
        emailer.send_email(subject=email.subject, body='From: {0}\nName: {1}\nMessage: {2}'.format(email.email, email.name, email.message), recipients=app.config.get_support_emails()) 
        return 'sent'
    except Exception as e:
        return HTTPException(500, "An internal error occured. Please try again later.")

