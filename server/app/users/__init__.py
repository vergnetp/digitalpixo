import app.config as config

def subscribe(email: str):        
    store = config.get_store()
    user = store.get_user_by_email(store.user, {'email':email})
    if user is not None:
        user['subscribed'] = True
    else:
        user = {'email': email, 'username': None, 'name': None, 'password': None, 'subscribed': True}
    store.save_entity(store.user, user)   
