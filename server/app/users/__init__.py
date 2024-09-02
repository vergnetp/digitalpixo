import app.config as config
from lib.errors import Error
from app.logic.errors import log_error

def subscribe(email: str):
    try:        
        store = config.get_store()
        user = store.get_user_by_email(email)
        if user is not None:
            user['subscribed'] = True
        else:
            user = {'email': email, 'username': None, 'name': None, 'password': None, 'subscribed': True}
        store.save_user(user)
    except Exception as e:
        err = Error(e)
        log_error(err)
        raise err
