import os, sys, signal
pth = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
sys.path.append(pth)

import uvicorn
from typing import Union
import lib.utils as utils

from fastapi import FastAPI

import api.translation.image as image
import api.translation.document as document
import api.payment.order as order
import api.email.contact as emailer
import api.admin.general as admin
import api.users as users

import app.config as config

from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

app = FastAPI()

origins = [  
    "http://localhost",
    "http://localhost:1000",
    "http://localhost:3000",
    "https://uat.digitalpixo.com",
    "https://digitalpixo.com",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(image.router)
app.include_router(document.router)
app.include_router(order.router)
app.include_router(emailer.router)
app.include_router(admin.router)
app.include_router(users.router)

@app.get("/")
def read_root():    
    return PlainTextResponse("Environment: {0}\nVersion: {1}\nBuilt: {2}\nProcess id: {3}".format(config.get_app_env(), config.get_version(), config.get_build_time(), os.getpid()))

@app.get("/shutdown")
def shutdown():
    os.kill(os.getpid(), signal.SIGTERM)
    return 'Server shutting down...'

@app.get("/test")
def test():
    fonts_path = utils.path.build_relative_path('fonts')
    print(os.path.exists(fonts_path))
    return fonts_path

if __name__ == '__main__':
    uvicorn.run("main:app", host='0.0.0.0', port=1000,reload=True)