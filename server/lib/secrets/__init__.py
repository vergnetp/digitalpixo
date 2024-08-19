#todo: retrieve that from env variables or some kind of safe
import lib.utils as utils

def get_google_credentials_path():
    return utils.build_path(utils.get_file_parent_folder(__file__), 'google.json')

def get_google_translate_key():
    # Google Translate (to translate text): https://cloud.google.com/translate/docs/reference/rest
    GoogleTranslateKey = "GOOGLE_API_KEY_REDACTED"
    return GoogleTranslateKey

def get_deepL_key():
    DeepLKey="DEEPL_KEY_REDACTED"
    return DeepLKey

def get_openAi_key():
    #OpenAi/ChatGPT (to generate descriptions): https://platform.openai.com/docs/overview
    OpenAiKey = "OPENAI_KEY_REDACTED" 
    return OpenAiKey

def get_test_stripe_key():
    return "sk_test_REDACTED_ROTATED"

def get_live_stripe_key():
    return 'todo'