import os, sys, signal, time, requests, json, threading, uuid
pth = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
sys.path.append(pth)
import user_agents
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
from lib.errors import ApiKeyError, Error

from starlette.middleware.base import BaseHTTPMiddleware
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse, JSONResponse, Response
from contextlib import asynccontextmanager
import asyncio

shutdown_event = asyncio.Event()
shutdown_requested = False

async def shutdown_server():   
    await shutdown_event.wait()    
    os.kill(os.getpid(), signal.SIGINT)

# Define a lifespan event
@asynccontextmanager
async def lifespan(app: FastAPI):
    # This will run when the service starts
    logger.info("FastAPI service has started!")
    # Set up the shutdown task
    asyncio.create_task(shutdown_server())
    yield
    # This will run when the service shuts down    
    logger.info("FastAPI service is shutting down.")
    config.get_store().close()
    logger.close()
    print('BYE!')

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


def get_device_info(request):
    try:
        user_agent_str = request.headers.get('user-agent')
        user_agent = user_agents.parse(user_agent_str)
        device_info = {
            "browser": user_agent.browser.family,     # e.g. 'Chrome'
            "browser_version": user_agent.browser.version_string,  # e.g. '86.0'
            "os": user_agent.os.family,               # e.g. 'Windows', 'iOS'
            "os_version": user_agent.os.version_string, # e.g. '10'
            "device": user_agent.device.family,       # e.g. 'iPhone'
            "is_mobile": user_agent.is_mobile,        # True/False
            "is_tablet": user_agent.is_tablet,        # True/False
            "is_pc": user_agent.is_pc,                # True/False
            "is_bot": user_agent.is_bot,              # True/False
        }
        return device_info
    except Exception as e:
        return {'error': str(e)}

class LoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware for logging request information and processing errors.

    This middleware logs the start and end time of each request, the request method, route, client IP, and any errors encountered.
    It also fetches geolocation data based on the client IP and stores all relevant information asynchronously.
    """

    async def dispatch(self, request: Request, call_next):
        global shutdown_requested
        origin = request.headers.get('origin')
        logger.debug(f'Request recieved from {origin} at {utils.get_now()}')
        errorResponse = JSONResponse(status_code=500, content={'detail':'Internal Error. Please try again later.'})
         
        if shutdown_requested: 
            print('Cannot process any request as a shutdown has beeen requested')  
            return errorResponse
                 
        start_time = utils.get_now()        
        ignored_routes = ['/', '/test', '/docs', '/openapi.json', '/shutdown'] # entry points we don't want to save in store
        route_name = request.scope["path"]
        route_name = request.scope["path"]        
        method = request.method                
        client_ip = request.client.host
        request_id = str(uuid.uuid4())
        device_info = get_device_info(request)
        if not route_name in ignored_routes:
            # Get some data from the Request            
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
                request_info = {
                    'id': request_id, 
                    'entry_point': route_name,
                    'start_time': start_time,
                    'end_time': None, 
                    'run_time': None,
                    'query_params': query_params,
                    'body': body,
                    'ip': client_ip,
                    'device_info': json.dumps(device_info),
                    'error': None
                }
                store = config.get_store()
                store.launch_save_entity('requests', request_info) 
               
        error=None
        formatted_process_time = None
 
        try:  
            perf_start_time = time.perf_counter()  
            logger.debug(f'Processing Request recieved from {origin} at {utils.get_now()}')            
            response = await call_next(request)           
            
            #raise Exception('test')
        except ApiKeyError as err:
            error = err
            errorResponse = JSONResponse(status_code=403, content={'detail':err.description})            
        except Exception as e:
            error = e      
        
        logger.debug(f'Processed Request recieved from {origin} at {utils.get_now()}')

        perf_end_time = time.perf_counter()
        process_time = perf_end_time - perf_start_time
        formatted_process_time = '{:.2f} ms'.format(process_time * 1000)        

        def log_request(): 
            try:   
                # Fetch geolocation data
                response = requests.get(f'http://ipinfo.io/{client_ip}/json')
                geolocation_data = response.json() if response.status_code == 200 else {}

                # Log request details                
                msg = f"Request {method} {route_name} completed in {formatted_process_time} ms"
                logger.info(f'{msg} by: {json.dumps(geolocation_data)}', truncate=False)
                if error:
                    logger.error(f'Error: {error}')
    
                # Save request info to the store
                if not route_name in ignored_routes:
                    request_info = {
                        'id': request_id,                         
                        'end_time': utils.get_now(), 
                        'run_time': formatted_process_time,                        
                        'error': str(error), 
                        **geolocation_data
                    }
                    #store = config.get_store()
                    store.save_entity('requests', request_info)
            except Exception as e:
                logger.error(f'Error in the FastAPI middleware background logging of the request: {e}')
        
        thread = threading.Thread(
            target=log_request            
        )
        thread.start()

        logger.debug(f'Response will be sent to {origin} at {utils.get_now()}')

        # Return the response to the client
        if error is not None:      
            errorResponse.headers['Access-Control-Allow-Credentials'] = 'true'
            errorResponse.headers['Access-Control-Allow-Origin'] = origin if origin else ''
            errorResponse.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
            errorResponse.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS' 
            errorResponse.headers["X-Process-Time"] = formatted_process_time         
            return errorResponse
        else:     
            response.headers["X-Process-Time"] = formatted_process_time             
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
async def shutdown(token: str):
    if not config.get_admin_token() == token:
        raise Exception("Unauthorized admin action. {0} is not correct.".format(token))
    global shutdown_requested  
    shutdown_requested = True 
    logger.info('Shutdown requested')
    pending_request = config.get_store().get_entity_by('requests', {'end_time': 'None'}, exception_safe=True)
    if not pending_request is None:
        raise Exception('Cannot shutdown as there is a pending request')    
    logger.info('Closing the store')
    config.get_store().close()
    logger.info('Shutting down..')
    logger.close()    
    shutdown_event.set() 
    return 'Server shutting down...'
   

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