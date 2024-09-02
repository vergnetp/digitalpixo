import os
import lib.utils as utils

def get_google_credentials_path():
    return utils.build_path(utils.get_file_parent_folder(__file__), 'google.json')

def get_google_translate_key():
    # Google Translate (to translate text): https://cloud.google.com/translate/docs/reference/rest
    return os.environ.get('APP_GOOGLE_KEY', None)

def get_deepL_key():
    return os.environ.get('APP_DEEPL_KEY', None)

def get_openAi_key():
    #OpenAi/ChatGPT (to generate descriptions): https://platform.openai.com/docs/overview
    return os.environ.get('APP_OPENAI_KEY', None)

def get_test_stripe_key():
    return "sk_test_REDACTED_ROTATED"

def get_live_stripe_key():
    return os.environ.get('APP_STRIPE_KEY', None)
