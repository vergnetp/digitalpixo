from typing import Union
import os
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi import HTTPException
from pydantic import BaseModel
import app.admin
import app.config
from lib.log import info
import app

from fastapi import APIRouter

router = APIRouter()


@router.post("/admin/delete_app",tags=["admin"])
def delete_app(token: str):     
    app.admin.delete_app(token)
    return "App deleted"   

@router.post("/admin/prepare_app",tags=["admin"])
def prepare_app(token: str, save_in_stripe: bool=False):     
    app.admin.prepare_app(token, save_in_stripe)
    return "App prepared"  

@router.get("/admin/download_log",tags=["admin"])
def download_log(token: str, date: str=None): 
    log_file = app.admin.get_log(token, date)
    return FileResponse(log_file, filename=os.path.basename(log_file),media_type='application/text')

@router.get("/admin/view_log",tags=["admin"])
def view_log(token: str, date: str=None): 
    log_file = app.admin.get_log(token, date)
    with open(log_file, 'r') as f:
        text = f.read()
        return PlainTextResponse(text)

