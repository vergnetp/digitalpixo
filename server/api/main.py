import os, sys, signal, time, requests, json, threading, uuid
pth = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
sys.path.append(pth)

import uvicorn
from typing import Union
import lib.utils as utils

from fastapi import FastAPI, Request

import api.translation.document as document
import api.payment.order as order
import api.email.contact as emailer
import api.admin.general as admin
import api.users as users

import app.config as config

import lib.log as logger

from starlette.middleware.base import BaseHTTPMiddleware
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

class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()

        # Get some data from the Request
        route_name = request.scope["path"]
        method = request.method
        client_ip = request.client.host 

        # Save the request info (background thread, exception safe)
        request_id= uuid.uuid4()
        request_info = {'id': request_id, 'entry_point': route_name, 'start_time': start_time, 'end_time': None }       
        store = config.get_store()
        store.save_entity('requests', request_info, background=True)

        # Process request
        response = await call_next(request)
        
        # Log and save more data (background thread, exception safe)
        end_time = time.time()
        def log_request(start_time, end_time, method, route_name, client_ip, request_id):    
            process_time = end_time - start_time
            formatted_process_time = '{:.2f}'.format(process_time * 1000)
            msg = f"Request {method} {route_name} completed in {formatted_process_time} ms"                     
            response = requests.get(f'http://ipinfo.io/{client_ip}/json')
            geolocation_data = response.json() if response.status_code == 200 else {}
            logger.log(f'{msg} by:\n{json.dumps(geolocation_data)}')
            store = config.get_store()
            request_info = {'id': request_id, 'end_time': time.time(), 'run_time': float(formatted_process_time), **geolocation_data }  
            store.save_entity('requests', request_info)            
        thread = threading.Thread(target=log_request, args=[start_time, end_time, method, route_name, client_ip, request_id])
        thread.start()
        
        # Return the response to the client of the API
        return response

app.add_middleware(LoggingMiddleware)

app.include_router(document.router)
app.include_router(order.router)
app.include_router(emailer.router)
app.include_router(admin.router)
app.include_router(users.router)

@app.get("/")
def read_root(): 
    msg = "Environment: {0}\nVersion: {1}\nBuilt: {2}\nProcess id: {3}".format(config.get_app_env(), config.get_version(), config.get_build_time(), os.getpid())
    return PlainTextResponse(msg)

@app.get("/shutdown")
def shutdown():
    os.kill(os.getpid(), signal.SIGTERM)
    return 'Server shutting down...'

@app.get("/test")
def test():
    logger.log()
    fonts_path = utils.path.build_relative_path('fonts')
    print(os.path.exists(fonts_path))
    return fonts_path

if __name__ == '__main__':
    uvicorn.run("main:app", host='0.0.0.0', port=1000,reload=True)