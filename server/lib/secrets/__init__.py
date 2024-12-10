import os
import lib.utils as utils
from lib.errors import TrackError

def get_google_credentials_path():
    try:
        return utils.build_path(utils.get_file_parent_folder(__file__), 'google.json')
    except Exception as e:
        raise TrackError(e)

def get_google_translate_key():
    # Google Translate (to translate text): https://cloud.google.com/translate/docs/reference/rest
    return os.environ.get('APP_GOOGLE_KEY', None)

def get_deepL_key():
    return os.environ.get('APP_DEEPL_KEY', None)

def get_openAi_key():
    #OpenAi/ChatGPT (to generate descriptions): https://platform.openai.com/docs/overview
    return os.environ.get('APP_OPENAI_KEY', None)

def get_test_stripe_key():
    return os.environ.get('APP_STRIPE_TEST_KEY', None)

def get_live_stripe_key():
    return os.environ.get('APP_STRIPE_KEY', None)
