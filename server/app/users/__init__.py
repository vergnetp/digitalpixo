import app.config as config
from lib.errors import Error

def subscribe(email: str):  
    try:      
        store = config.get_store()
        user = store.get_user_by_email(store.user, {'email':email})
        if user is not None:
            user['subscribed'] = True
        else:
            user = {'email': email, 'username': None, 'name': None, 'password': None, 'subscribed': True}
        store.save_entity(store.user, user)  
    except Exception as e:
        raise Error(e, f'Error while subscribing {email}') 
