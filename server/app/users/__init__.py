import app.config as config
from lib.errors import Error
from app.logic.errors import log_error

def subscribe(email: str):
    try:        
        store = config.get_store()
        store.save_user({'email': email, 'username': None, 'name': None, 'password': None})
    except Exception as e:
        err = Error(e)
        log_error(err)
        raise err
