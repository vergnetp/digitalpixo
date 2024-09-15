import json, os, html
import requests
import multiprocessing.pool
import lib.secrets as secrets
import lib.log as logger
import lib.utils as utils

# Retrieve API keys from secrets module
GoogleTranslateKey = secrets.get_google_translate_key()
DeepLKey = secrets.get_deepL_key()

def translate_text(text, target_language='English', logLevel=2, model='google', context=None, dummy=None):
    """
    Translates a single piece of text into the specified target language using either Google Translate or DeepL.

    Args:
        text (str): The text to be translated.
        target_language (str): The language to translate the text into. Defaults to 'English'.
        logLevel (int): Logging level for the function's internal logging.
        model (str): The translation model to use ('google' or 'deepl' or 'openai'). Defaults to 'google'.
        context (str): The entire text, or some context the text should be referred to. Does not work for google. Defaults to None.

    Returns:
        str: The translated text.

    Raises:
        Exception: If the API call fails or if the target language is not supported.
    """
    #if not text:
        #return text    
    details = utils.get_language_details(target_language)
    
    if model == 'google':
        logger.info(f'--- Calling Google Translate, asking to translate: {text}', logLevel)
        abr = details.get('google', None)
        if abr is None:
            raise Exception(f"--- Error in Google Translate, the target language is not supported ({target_language})")
        url = "https://translation.googleapis.com/language/translate/v2"
        params = {
            'q': text,
            'target': abr,
            'format': 'text',
            'key': GoogleTranslateKey
        }
        try:
            res = requests.get(url, params=params)
        except Exception as e:           
            raise Exception(f"--- Error in Google Translate, the call did NOT work. More details: {str(e)}")
        
        if res.status_code == 200:
            jsn = res.json()
            try:
                output = str(jsn['data']['translations'][0]['translatedText'])
                output= html.unescape(output)
                logger.info(f'--- Calling Google Translate, output: {output}', logLevel)
                return output
            except Exception as e:
                raise Exception(f"--- Error in Google Translate, the call worked but the result is not in the expected format. More details: {str(e)}")
        else:
            raise Exception(f"--- Error in Google Translate, the call did NOT work. More details: {res.text}")
    
    if model == 'openai':
        import lib.generate as openai
        prompt = f"Translate the following in {target_language}: '{text}'"    
        if context:
            prompt = f"Part of {context}, translate the following in {target_language}, keeping the | separator and returning the result directly: '{text}'"
        res = openai.call_chatGpt(prompt, logLevel)
        return res

    if model == 'deepl':  # Use DeepL for translation
        logger.info(f'--- Calling DeepL, asking to translate: {text}', logLevel)
        abr = details.get('deepl', None)
        if abr is None:
            raise Exception(f"--- Error in DeepL, the target language is not supported ({target_language})")
        url = "https://api-free.deepl.com/v2/translate"
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'DeepL-Auth-Key {DeepLKey}'
        }
        body = {
            "text": [text],
            "target_lang": abr,
            "context": context            
        }       
        res = requests.get(url, data=json.dumps(body), headers=headers)
        
        if res.status_code == 200:
            jsn = res.json()
            try:
                output = str(jsn['translations'][0]['text'])
                output= html.unescape(output)
                logger.info(f'--- Calling DeepL, output: {output}', logLevel)
                return output
            except Exception as e:
                raise Exception(f"--- Error in DeepL, the call worked but the result is not in the expected format. More details: {str(e)}")
        else:
            raise Exception(f"--- Error in DeepL, the call did NOT work. More details: {res.text}")

def translate_sentences(sentences: list = [], target_language: str = 'English', translation_model: str = 'google', delete_only: bool=False, context: str=None):
    """
    Translates a list of sentences into the specified target language using concurrent threads.

    Args:
        sentences (list): A list of sentences (strings) to be translated. 
                          If a sentence is None or empty, it will be returned as-is.
        target_language (str): The language to translate the sentences into. Defaults to 'English'.
        translation_model (str): The translation model to use (e.g., 'google'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.

    Returns:
        list: A list of translated sentences. If a sentence could not be translated due to an error,
              the original sentence is returned instead.

    Example:
        sentences = ["Hello, world!", "How are you?"]
        translated = translate_sentences(sentences, target_language='Spanish', translation_model='google')
        Output: ['Hola, mundo!', '¿Cómo estás?']
    """
    start = utils.get_now()
    profiler = utils.Pofiler()
    logger.info(f'Starting translating {len(sentences)} sentences at {start}')
    wait_time = 100  # Estimated wait time for an external API call in milliseconds
    compute_time = 10  # Estimated computation time for each translation in milliseconds
    nb_threads = max(1, int(os.cpu_count() * (1 + wait_time / compute_time)))

    def _translate(original):        
        if not original:
            return original
        try:
            if delete_only:
                return ''
            else:
                return translate_text(str(original), target_language, logLevel=100, model=translation_model, context=context)
        except Exception as e:
            print(f"Error translating '{original}': {e}")
            return original  # Fallback to original text if translation fails
    
    useOld = True
    if useOld:       
        with multiprocessing.pool.ThreadPool(nb_threads) as pool:
            res = pool.map(_translate, sentences)        
        logger.info(f'Finished translating the {len(sentences)} sentences in {profiler.get_elapsed_time()} ms. That was initiated at {start}.')
        return res
    else:
        newWay = ['###'.join(sentences)]
        with multiprocessing.pool.ThreadPool(nb_threads) as pool:
            res = pool.map(_translate, newWay)
            
        logger.info(f'Finished translating the {len(newWay)} sentences in {profiler.get_elapsed_time()} ms. That was initiated at {start}.')
        newRes=res[0].split('###')
        print(newRes)
        print(sentences)
        print(f'There are {len(sentences)} original sentences and {len(newRes)} translated ones.')
        return newRes
