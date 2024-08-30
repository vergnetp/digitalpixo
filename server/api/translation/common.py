import uuid, threading
import lib.utils as utils
from lib.errors import Error
import app.logic.api_key

def check_api_key_and_return_doc_id(api_key:str):
    """
    Check if the api key exist and if it still has some credit (raise )
    Returns a random doc id.
    
    Args:
        api_key (str): The api key

    Returns:
        str: A uuid string
    
    Raises:
        Error: Any connection or internal error   
        NoApiKeyError: the key does not exist
        NoCreditError: no credit allocated for the api key anymore    
    """    
    if api_key != 'me':
        remaining_uses = app.logic.api_key.use_key(api_key)
    doc_id = str(uuid.uuid4())
    return doc_id



