from typing import Union
import os
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi import HTTPException
from pydantic import BaseModel
import app.users
import app.config
from lib.errors import Error
from lib.log import info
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
    email = user.email    
    app.users.subscribe(email)
    return 'Thank you for your subscription.'   
