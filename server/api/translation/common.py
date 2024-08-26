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

def get_language_code(target_language: str='English', translation_model: str='google'):
    """
    Returns the language code for the given target_language and translation_model, e.g. 'en'

    Args:
        target_language (str, optional): The target language to translate to. Defaults to 'English'.
        translation_model (str, optional): The translation platform to use. Defaults to 'google'.

    Raises:
        Error: if the target_language is not found
        Error: if the langue is found but not supported by the translation platform

    Returns:
        str: Short code for the language, as understood by the translation model
    """    
    language_details = utils.get_language_details(target_language)
    if language_details is None:
        raise Error(None, f'{target_language} is not supported', 'Check the spelling or refer to the list of supported languages')
    language_code = language_details.get(translation_model, None)
    if language_code is None:
        raise Error(None, f'{target_language} is not supported by {translation_model}', 'Refer to the list of supported languages')
    return language_code

def launch_Files_cleaning(doc_id: str):
    """
    Spawn a thread that will delete all files matching resources/temp/{doc_id}*.*
    
    Args:
        doc_id (str): The document id
    """    
    def _delete(document_id):
        utils.delete_temp_files_by_id(document_id)
    thread = threading.Thread(target=_delete, args=[doc_id])
    thread.start()