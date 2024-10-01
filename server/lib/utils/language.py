import lib.utils.path as path
from lib.errors import TrackError
import json

def get_language_details(lang='English'):
    """
    From config/languages.json, return the language code for each translation platform for the given language.
    Return None if the language is not found.
    Example: {"language":"English","paddleocr":"en","tesseract":"eng","google":"","deepl":"EN-US"}.
    In this example, google doesn't support English.

    Args:
        lang (str, optional): The language of interest. Defaults to 'English'. 
    """
    try:
        json_file = path.build_path(path.get_config_folder(), 'languages.json')
        with open(json_file,'r') as f:
            txt = f.read()        
            js=json.loads(txt)       
            data=js['data']
            for l in data:
                if l['language'] == lang:
                    return l
        return None
    except Exception as e:
        raise TrackError(e)
