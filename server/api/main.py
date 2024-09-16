import os, sys, signal, time, requests, json, threading, uuid
pth = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
sys.path.append(pth)

import uvicorn
from typing import Union
import lib.utils as utils

from fastapi import FastAPI, Request, HTTPException


import api.translation.document as document
import api.payment.order as order
import api.email.contact as emailer
import api.admin.general as admin
import api.users as users

import app.config as config

import lib.log as logger
from lib.errors import ApiKeyError

from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, JSONResponse, Response
from contextlib import asynccontextmanager



# Define a lifespan event
@asynccontextmanager
async def lifespan(app: FastAPI):
    # This will run when the service starts
    logger.info("FastAPI service has started!")
    yield
    # This will run when the service shuts down
    logger.info("FastAPI service is shutting down.")

# Create the FastAPI application with the lifespan context manager
app = FastAPI(lifespan=lifespan)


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
    """
    Middleware for logging request information and processing errors.

    This middleware logs the start and end time of each request, the request method, route, client IP, and any errors encountered.
    It also fetches geolocation data based on the client IP and stores all relevant information asynchronously.
    """

    async def dispatch(self, request: Request, call_next):        
        # Get some data from the Request
        route_name = request.scope["path"]
        method = request.method
        origin = request.headers.get('origin')
        client_ip = request.client.host
        body = None
        query_params = None
        content_type = request.headers.get("content-type", "")
        if not "multipart/form-data" in content_type:
            try:
                query_params = request.query_params
                if query_params:
                    query_params =json.dumps(dict(query_params))      
                
                if request.method in ["POST", "PUT"]:
                    body = await request.body()  
                    request = Request(request.scope, receive=lambda: {"type": "http.request", "body": body})
                    if body:
                        body = body.decode('utf-8')
            except:
                pass
        
        error=None

        # Save the request info (background thread, exception safe)
        request_id = str(uuid.uuid4())
        start_time = time.perf_counter()
        request_info = {
            'id': request_id, 
            'entry_point': route_name, 
            'start_time': start_time, 
            'end_time': None, 
            'query_params': query_params,
            'body': body,
            'ip': client_ip
        }
        try:
            with config.get_store() as store:
                store.save_entity('requests', request_info, background=True)
        except Exception as e:
            error = e

        # Process request        
        errorResponse = JSONResponse(status_code=500, content={'detail':'Internal Error. Please try again later.'})
        try:            
            response = await call_next(request)
            end_time = time.perf_counter()
            process_time = end_time - start_time
            formatted_process_time = '{:.2f} ms'.format(process_time * 1000)
            response.headers["X-Process-Time"] = formatted_process_time
        except ApiKeyError as err:
            error = err
            errorResponse = JSONResponse(status_code=403, content={'detail':err.description})            
        except Exception as e:
            error = e      
        errorResponse.headers['Access-Control-Allow-Credentials'] = 'true'
        errorResponse.headers['Access-Control-Allow-Origin'] = origin if origin else ''
        errorResponse.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        errorResponse.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS'

        print(f'########### {error}')

        def log_request(start_time, end_time, method, route_name, client_ip, request_id, error): 
            try:          
                process_time = end_time - start_time
                formatted_process_time = '{:.2f}'.format(process_time * 1000)  # Convert to milliseconds

                msg = f"Request {method} {route_name} completed in {formatted_process_time} ms"

                # Fetch geolocation data
                response = requests.get(f'http://ipinfo.io/{client_ip}/json')
                geolocation_data = response.json() if response.status_code == 200 else {}

                # Log request details
                logger.info(f'{msg} by: {json.dumps(geolocation_data)}', truncate=False)
                if error:
                    logger.error(f'Error: {error}')
    
                # Save request info to the store
                request_info = {
                    'id': request_id, 
                    'end_time': end_time, 
                    'run_time': float(formatted_process_time),
                    'error': str(error), 
                    **geolocation_data
                }
                with config.get_store() as store:
                    store.save_entity('requests', request_info)
            except Exception as e:
                logger.error(f'Error in the FastAPI middleware background logging of the request: {e}')

        end_time = time.perf_counter()
        thread = threading.Thread(
            target=log_request, 
            args=[start_time, end_time, method, route_name, client_ip, request_id, error]
        )
        thread.start()

        if error is not None:                
            return errorResponse

        # Return the response to the client       
        return response


app.add_middleware(LoggingMiddleware)

app.include_router(document.router)
app.include_router(order.router)
app.include_router(emailer.router)
app.include_router(admin.router)
app.include_router(users.router)

@app.get("/")
def read_root(): 
    try:
        msg = "Environment: {0}\nVersion: {1}\nBuilt: {2}\nProcess id: {3}".format(config.get_app_env(), config.get_version(), config.get_build_time(), os.getpid())
        return PlainTextResponse(msg)
    except Exception as e:
        raise HTTPException(500, 'Internal Error')

@app.get("/shutdown")
def shutdown():
    try:
        os.kill(os.getpid(), signal.SIGTERM)
        return 'Server shutting down...'
    except Exception as e:
        raise HTTPException(500, 'Internal Error')

@app.get("/test")
def test():
    try:
        logger.info()
        fonts_path = utils.path.build_relative_path('fonts')
        print(os.path.exists(fonts_path))
        return fonts_path
    except Exception as e:
        raise HTTPException(500, 'Internal Error')

if __name__ == '__main__':
    uvicorn.run("main:app", host='0.0.0.0', port=1000,reload=True)