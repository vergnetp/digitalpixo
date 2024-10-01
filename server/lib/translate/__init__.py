from lib.translate.text import *
from lib.translate.document import *
from lib.errors import TrackError
import lib.utils as utils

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
    try: 
        language_details = utils.get_language_details(target_language)
        if language_details is None:
            raise Exception(f'{target_language} is not supported. Check the spelling or refer to the list of supported languages')
        language_code = language_details.get(translation_model, None)
        if language_code is None:
            raise Exception(f'{target_language} is not supported by {translation_model}. Refer to the list of supported languages')
        return language_code
    except Exception as e:
        raise TrackError(e)
