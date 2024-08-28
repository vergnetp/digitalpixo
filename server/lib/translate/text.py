import json
import requests
import lib.secrets as secrets
from lib.log import log
import lib.utils as utils

GoogleTranslateKey = secrets.get_google_translate_key()
DeepLKey=secrets.get_deepL_key()

def translate_text(text, target_language='English', logLevel=2, model='google'):
    details = utils.get_language_details(target_language)    
    if model=='google':
        log('--- Calling Google Translate, asking to translate: {0}'.format(text), logLevel)
        abr = details.get('google', None)
        if abr is None:
            raise Exception("--- Error in Google Translate, the target language is not supported ({0})".format(str(target_language)))
        url = f"https://translation.googleapis.com/language/translate/v2"
        params = {
            'q': text,
            'target': abr,
            'format':'text',
            'key': GoogleTranslateKey
        }
        try:
            res = requests.get(url, params=params)
        except:
            try:
                res = requests.get(url, params=params)
            except Exception as e:
                raise Exception("--- Error in Google Translate, the call did NOT work. More details: {0}".format(str(e)))
        if res.status_code == 200:
            jsn = res.json()
            try:
                output = str(jsn['data']['translations'][0]['translatedText'])
                log('--- Calling Google Translate, output: {0}'.format(output), logLevel)
                return output
            except Exception as e:
                raise Exception("--- Error in Google Translate, the call worked but the result is in the expected format. More details: {0}".format(str(e)))
        else:        
            raise Exception("--- Error in Google Translate, the call did NOT work. More details: {0}".format(res.text))
    else:
        log('--- Calling DeepL, asking to translate: {0}'.format(text), logLevel)
        abr = details.get('deepl', None)
        if abr is None:
            raise Exception("--- Error in DeepL, the target language is not supported ({0})".format(str(target_language)))
        url = f"https://api-free.deepl.com/v2/translate"
        headers = {
        'Content-Type': 'application/json',
        'Authorization': 'DeepL-Auth-Key {0}'.format(DeepLKey)
        }
        body={
        "text": [
            text
        ],
        "target_lang": abr            
        }       
        res = requests.get(url, data=json.dumps(body), headers=headers)
        if res.status_code == 200:
            jsn = res.json()
            try:
                output = str(jsn['translations'][0]['text'])
                log('--- Calling DeepL, output: {0}'.format(output), logLevel)
                return output
            except Exception as e:
                raise Exception("--- Error in DeepL, the call worked but the result is in the expected format. More details: {0}".format(str(e)))
        else:        
            raise Exception("--- Error in DeepL, the call did NOT work. More details: {0}".format(res.text))
       