import random, json, os
from enum import Enum
import lib.stripe as stripe
from lib.errors import Error
import lib.log as logger
import lib.utils as utils
import app.model as model
import inspect

class Store_Env(Enum):
    DEV = 'dev'
    UAT = 'uat'
    PROD = 'prod'
    TEST = 'test'
    def __str__(self):
        return str(self.value)

class App_Config():
    def __init__(self, error_mode: bool=None, error_proba: int=None, support_emails: list[str]=None, store_alias: str=None, store_env: Store_Env=None, stripe_mode: stripe.Stripe_Mode=None, external_dependencies: list[str]=None, website_domain: str=None, version: str=None, app_env: str=None):
        self.error_mode = error_mode  # Wether to allow testing
        self.error_proba = error_proba  # Proba that an exception happens if ERROR_MODE is on
        self.support_emails = support_emails # Where to send critical error report to 
        self.store_alias = store_alias # The alias of the store (probably database , behind the scene)
        self.store_env = store_env # Store environment
        self.stripe_mode = stripe_mode # Stripe mode
        self.external_dependencies = external_dependencies # List of urls that need to be working for the app to work properly
        self.website_domain = website_domain # The domain of the website (where to refer customer to in our emails to them etc)
        self.version = version
        self.app_env = app_env
        self.build_time = None
        self.app_admin_token = None

_override_config = None
_shown = False

def _check_config(config:App_Config):
    if config.error_mode is None:
        config.error_mode = False
    if config.error_proba is None:
        config.error_proba = 0
    if config.website_domain is None:
        config.website_domain = 'http://localhost:3000'
    if config.external_dependencies is None:
        config.external_dependencies = ['https://stripe.com']
    if config.store_env is None:
        config.store_env = Store_Env.DEV
    if config.store_alias is None:
        config.store_alias = 'default'
    if config.stripe_mode is None:
        config.stripe_mode =  stripe.config.Stripe_Mode.TEST
    if config.support_emails is None:
        config.support_emails = ['vergnetp@yahoo.fr']
    if config.app_env is None:
        config.app_env = os.environ.get('APP_ENV', 'dev')
    if config.version is None:
        config.version = os.environ.get('APP_VERSION', 'unknown')
    if config.build_time is None:
        config.build_time = os.environ.get('APP_BUILD_TIME', 'N/A')
    if config.app_admin_token is None:
        config.app_admin_token = os.environ.get('APP_ADMIN_TOKEN', None)

def override_config(error_mode: bool=None, error_proba: int=None, support_emails: list[str]=None, store_alias: str=None, store_env: Store_Env=None, stripe_mode: stripe.Stripe_Mode=None, external_dependencies: list[str]=None, website_domain: str=None, version: str=None, app_env: str=None):
    """
    By default the config is loaded from app/config/config_{env}.json where {env} is injected from lib.env.get_app_env()
    
    NB. The config is hard coded if the file is not found.
    
    This function gives you a chance to override some elements of the config.
    
    The override only lives in the app process memory.

    Args:
        error_mode (bool, optional): Wether to allow testing of random errors. Defaults to None.
        error_proba (int, optional): Proba that an exception happens if error_mode is on. Defaults to None.
        support_emails (list[str], optional): Where to send critical error report to. Defaults to None.
        store_alias (str, optional): The alias of the store (probably database , behind the scene). Defaults to None
        store_env (Store_Env, optional): Store environment. Defaults to None.
        stripe_mode (stripe.Stripe_Mode, optional): Stripe mode (live of test). Defaults to None.
        external_dependencies (list[str], optional): List of urls that need to be working for the app to work properly. Defaults to None.
        website_domain (str, optional): The domain of the website (where to refer customer to in our emails to them etc). Defaults to None.
        version (str, optional): The version of the app
        app_env (str, optional): The environment ('dev', 'test', 'uat', 'prod)
    """    
    global _override_config    
    _override_config = App_Config(error_mode, error_proba, support_emails, store_env, store_alias, stripe_mode, external_dependencies, website_domain, version, app_env)

def get_config():
    """
    Returns the App_Config object used by the app.
    Everytime the app needs the config, it is dynamically built like so:
    - loaded from app/config/config_{env}.json where {env} is injected from lib.env.get_app_env()
    - hard coded to some dev defaults if the above file is not found
    - potentially partially overriden if override_config was programatically called

    Notes:
    - If the app is running, any change to the json files would be captured
    - This could lead to inconsistency (e.g. half objects saved in dev store then in prod store)

    Returns an App_Config object:
    - error_mode (bool, optional): Wether to allow testing of random errors. Defaults to False.
    - error_proba (int, optional): Proba that an exception happens if error_mode is on. Defaults to 0.
    - support_emails (list[str], optional): Where to send critical error report to. Defaults to ['vergnetp@yahoo.fr'].
    - store_alias (str, optional): Store environment. Defaults to 'default'.
    - store_env (Store_Env, optional): Store environment. Defaults to Store_Env.DEV.    -
    - stripe_mode (stripe.Stripe_Mode, optional): Stripe mode (live of test). Defaults to stripe.config.Stripe_Mode.TEST.
    - external_dependencies (list[str], optional): List of urls that need to be working for the app to work properly. Defaults to ['https://stripe.com'].
    - website_domain (str, optional): The domain of the website (where to refer customer to in our emails to them etc). Defaults to 'localhost:3000'.
    - version (str, optional): The version of the app (should match a branche in source control)
    - app_env (str, optional): The environment ('dev', 'test', 'uat', 'prod)
    - build_time (str, optional): The Docker build time
    - app_admin_token (str, optional): The admin secret token to pass when calling admin functions
    """
    global _shown
    if _override_config is not None and _override_config.get('app_env', None) is not None:
        env = _override_config.get('app_env', None)
    else:   
        env = os.environ.get('APP_ENV', None)
        if env is None:
            env = 'dev'            
            if not _shown:
                logger.debug('APP_ENV not found in environment variables, reverting to "dev"')               
    json_file = utils.build_path(utils.get_file_parent_folder(__file__), 'config_{0}.json'.format(env))
    if not os.path.exists(json_file):
        logger.info('WARNING: {0} does not exist'.format(json_file))
        config = App_Config()
    else:
        with open(json_file, 'r') as f:
            text = f.read()
            js = json.loads(text)
            config = App_Config(**js)
            config.store_env = Store_Env(config.store_env)
            config.stripe_mode = stripe.Stripe_Mode(config.stripe_mode)
            if not config.app_env == env:
                config.app_env = env
            if not os.environ.get('APP_VERSION', None) is None:
                config.version = os.environ.get('APP_VERSION', None)
    if _override_config is not None:
        dic = _override_config.__dict__
        for key in dic.keys():
            if dic[key] is not None:
                config.__setattr__(key, dic[key])
    _check_config(config)
    stripe.config.initialize(stripe.config.Stripe_Config(config.stripe_mode))
    if not _shown:
        logger.debug("Config: {0}".format(config.__dict__))
        _shown = True    
    return config

def get_admin_token():
    """
    Returns:
        str/None: The admin secret token to pass when calling admin functions
    """
    return get_config().app_admin_token

def get_build_time():
    """
    Returns:
        str/None: The Docker build time
    """
    t = get_config().build_time
    tokens = t.split('#')
    if len(tokens) > 1:
        t = '{0} {1}'.format(tokens[1], tokens[0])
    return t

def get_version():
    """
    Returns:
        str/None: The version of the app
    """
    return get_config().version

def get_app_env():
    """
    Returns:
        str: The environment ('dev', 'test', 'uat', 'prod)
    """
    return get_config().app_env

def get_website_domain():
    """
    Returns:
        str: The domain of the website (where to refer customer to in our emails to them etc). Defaults to 'localhost:3000'
    """    
    return get_config().website_domain

def get_external_dependencies():
    """
    Returns:
        List[str]: The list of urls that need to be working for the app to work properly
    """    
    return get_config().external_dependencies

def get_support_emails():
    """
    Returns the list of support email inboxes

    Returns:
        list[str]: The list
    """    
    return get_config().support_emails

def test_error():
    """
    If ERROR_MODE is on, then return True ERROR_PROBA percent of times

    Returns:
        bool: wether to apply the test or not (e.g. raise an exception) 
    """    
    return get_config().error_mode is True and random.random() > (1 - get_config().error_proba)

def get_store_env():
    return get_config().store_env

def get_store_alias():
    return get_config().store_alias

_store=None
try:
    _store = model.Store(get_store_alias(), get_store_env(), 'MainStore')
except:
    pass

def get_store():
    """
    Returns:
        Store: an object that enable to save_order, get_customer etc
        Is created once upon loading of this module, so that changes in config (new database) woudl not be picked up (need an app restart)
    """
    try: 
        global _store        
        if _store is None:
            import inspect
            frame = inspect.currentframe()       
            caller_frame = frame.f_back       
            caller_info = f'{caller_frame.f_code.co_filename}.{caller_frame.f_code.co_name} (line {caller_frame.f_lineno})'
            _store = model.Store(get_store_alias(), get_store_env(), caller_info)        
        return _store
    except Error as e:          
        raise Error(e, 'Error while creating the Store')
       