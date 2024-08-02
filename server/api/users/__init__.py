from typing import Union
import os
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi import HTTPException
from pydantic import BaseModel
import app.users
import app.config
from lib.log import log
import app

from fastapi import APIRouter

router = APIRouter()

class User(BaseModel):
    email: str=None
    username: str=None
    name: str=None
    password: str=None

@router.post("/users/subscribe",tags=["users"])
def subscribe(user: User): 
    try:        
        email = user.email
        app.users.subscribe(email)
        return {'result': 'Thank you for your subscription'}
    except Exception as e:
        log(str(e))
        return HTTPException(500, "An internal error occured. Please try again later.")
