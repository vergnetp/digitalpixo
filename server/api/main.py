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
from fastapi.responses import PlainTextResponse, JSONResponse, Response, FileResponse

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
    logger.info("FastAPI service starting...")
    config.get_store().open()    
    # Set up the shutdown task
    asyncio.create_task(shutdown_server())
    logger.info("FastAPI service has started!")
    yield
    logger.info("FastAPI service fully operational.")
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
    Middleware for logging request information, handling errors, and performing request lifecycle timing.
    Optimized to handle file responses without modifying their content.
    """

    async def dispatch(self, request: Request, call_next):
       
        logger.debug('===========')
        global shutdown_requested
        
        print(f"Headers: {request.headers}")        
        print(f"ip: {request.headers.get('ip', None)}")
        print(f"x-forwarded-for: {request.headers.get('x-forwarded-for', None)}")
        print(f"host: {request.client.host}")

        client_ip = request.headers.get('ip', None)
        if client_ip is None or client_ip == '127.0.0.1':
            client_ip = request.headers.get('x-forwarded-for', request.client.host)
        origin = request.headers.get('origin', 'Unknown')
        

        error_response = JSONResponse(status_code=500, content={'detail': 'Internal Error. Please try again later.'})

        # Handle server shutdown scenario
        if shutdown_requested:
            logger.warning("Shutdown requested, cannot process any more requests.")
            return error_response

        start_time = utils.get_now()
        route_name = request.scope["path"]
        method = request.method
        request_id = str(uuid.uuid4())
        device_info = get_device_info(request)

        # Define routes that should be ignored by logging and data storage
        ignored_routes = ['/', '/test', '/docs', '/openapi.json', '/shutdown']
        should_log = route_name not in ignored_routes

        # Initialize response variable
        response = None
        error = None
        formatted_process_time = None

        if should_log:
            logger.debug(f" ------- Request received {route_name} from {origin} (IP: {client_ip}) at {start_time}")
            body, query_params = None, None
            content_type = request.headers.get("content-type", "")
            if "multipart/form-data" not in content_type:
                try:
                    query_params = json.dumps(dict(request.query_params)) if request.query_params else None
                    if method in ["POST", "PUT"]:
                        body = await request.body()
                        body = body.decode('utf-8') if body else None
                except Exception as e:
                    logger.error(f"Error processing request body or query params: {e}")

            request_info = {
                'id': request_id,
                'entry_point': route_name,
                'start_time': start_time,
                'end_time': None,
                'run_time': None,
                'query_params': query_params,
                'body': body,
                'ip': client_ip,
                'origin': origin,
                'device_info': json.dumps(device_info),
                'error': None,
            }
            store = config.get_store()
            store.launch_save_entity('requests', request_info)

        try:
            perf_start_time = time.perf_counter()
            #print('will execute request...')
            response = await call_next(request)  
            #print('Request executed.')          
        except ApiKeyError as err:
            #print('api key error in request...')
            error = err
            error_response = JSONResponse(status_code=403, content={'detail': err.description})
        except Exception as e:
            #print('error in request...')
            error = e
        finally:
            perf_end_time = time.perf_counter()
            process_time = perf_end_time - perf_start_time
            formatted_process_time = f'{process_time * 1000:.2f} ms'

        # If the response is a file, don't alter its content
        if isinstance(response, FileResponse):
            logger.debug(f"File response detected for {route_name}, skipping content modification.")

        if should_log:
            def log_request():                
                try:
                    geolocation_data = {}
                    try:
                        response = requests.get(f'http://ipinfo.io/{client_ip}/json')
                        if response.status_code == 200:
                            geolocation_data = response.json()
                    except Exception as geo_err:
                        logger.error(f"Error fetching geolocation data: {geo_err}")

                    logger.info(f"Request {method} {route_name} completed in {formatted_process_time} ms from {json.dumps(geolocation_data)}")
                    if error:
                        logger.error(f"Error encountered: {error}")

                    request_info = {
                        'id': request_id,
                        'end_time': utils.get_now(),
                        'run_time': formatted_process_time,
                        'error': str(error),
                        'geolocation_data': json.dumps(geolocation_data),
                    }
                    store.save_entity('requests', request_info)
                except Exception as log_err:
                    logger.error(f"Error in background logging: {log_err}")                

            threading.Thread(target=log_request).start()

        logger.debug(f" ------- Request finished {route_name} from {origin} (IP: {client_ip}) at {utils.get_now()}")
        if error:
            error_response.headers.update({
                'Access-Control-Allow-Credentials': 'true',
                'Access-Control-Allow-Origin': ','.join(origins), #origin if origin else '',
                'Access-Control-Allow-Headers': '*',#'Origin, X-Requested-With,Content-Type, Authorization',
                'Access-Control-Allow-Methods':  '*',#'GET, POST, PUT, DELETE, OPTIONS',
                "X-Process-Time": formatted_process_time if formatted_process_time else 'unknown',
            })
            return error_response
        else:
            response.headers["X-Process-Time"] = formatted_process_time if formatted_process_time else 'unknown'
            return response

try:
    app.add_middleware(LoggingMiddleware)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],
    )

    app.include_router(document.router)
    app.include_router(order.router)
    app.include_router(emailer.router)
    app.include_router(admin.router)
    app.include_router(users.router)
except Exception as e:
    print(f'App will not run properly as it coudl not add all middlewares and routers: {e}')
    raise e
        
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
