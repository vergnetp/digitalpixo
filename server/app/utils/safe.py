import app.config as config

def safe_save(entity):
    store = config.get_store()
    