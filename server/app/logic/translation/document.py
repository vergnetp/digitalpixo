import json
import threading, os
import lib.log as logger
from lib.errors import Error, ApiKeyError
import lib.secrets as secrets
import lib.utils as utils
import lib.translate as translation

# Wether to clean the input/output files:
CLEAN_FILES = False
# Wether to use deepl only for docuemnt translation (as of 08/2024, th ebeta version of Google is brocken)
GOOGLE_IS_BROKEN = True

def google_translate_document(input_path: str, output_path: str, language_code: str, mime_type: str = 'application/pdf'):
    """
    Translates a document using Google Cloud Translation API and saves the translated document.

    Args:
        input_path (str): Path to the input document to be translated.
        output_path (str): Path where the translated document will be saved.
        language_code (str): Language code to translate the document to (e.g., 'en' for English).
        mime_type (str): MIME type of the document. Defaults to 'application/pdf'.

    Returns:
        None: The translated document is saved to the specified output file path.
    """
    from google.cloud import translate_v3beta1 as translate
    google_credentials_path = secrets.get_google_credentials_path()
    os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = google_credentials_path    
    with open(google_credentials_path, 'r') as f:
        credentials = json.load(f)
        project_id = credentials.get('project_id')    
    if not project_id:
        raise ValueError("Project ID not found in Google Cloud credentials.")
    client = translate.TranslationServiceClient()
    location = "global"
    with open(input_path, "rb") as document:
        document_content = document.read()
    document_input_config = {
        "content": document_content,
        "mime_type": mime_type,
    }
    response = client.translate_document(
        request={
            "parent": f"projects/{project_id}/locations/{location}",
            "target_language_code": language_code,
            "document_input_config": document_input_config,
        }
    ) 
    with open(output_path, 'wb') as output_file:
        output_file.write(response.document_translation.byte_stream_outputs[0])

def deepl_translate_document(input_path: str, output_path: str, language_code: str):
    """
    Translates a document using DeepL API and saves the translated document.

    Args:
        input_path (str): Path to the input document to be translated.
        output_path (str): Path where the translated document will be saved.
        language_code (str): Language code to translate the document to (e.g., 'EN' for English).

    Returns:
        None: The translated document is saved to the specified output file path.
    """
    import deepl
    deepl_api_key = secrets.get_deepL_key() 
    translator = deepl.Translator(deepl_api_key)
    try:
        translator.translate_document_from_filepath(
            input_path, 
            output_path, 
            target_lang=language_code
        )
    except deepl.DeepLException as e:
        raise RuntimeError(f"Error translating document: {str(e)}") from e
    if not os.path.exists(output_path):
        raise FileNotFoundError(f"Failed to save the translated document to {output_path}.")

def translate_document(file: bytes, filename: str, ext: str, document_id: str = None, target_language: str = 'English', translation_model: str = 'deepl', document_model: str = 'digitalpixo') -> str:    
    """
    Translates a document file to the specified target language using the specified translation model.

    Args:
        file (bytes): The binary file to be translated.
        filename (str): The original filename of the document.
        ext (str): The file extension.
        document_id (str, optional): The document ID used for naming the temporary files. Defaults to None.
        target_language (str, optional): The language to translate the document into. Defaults to 'English'.
        translation_model (str, optional): The translation model to use ('deepl', 'google', etc.). Defaults to 'deepl'.
        document_model (str, optional): The document processing model to use ('digitalpixo', 'deepl', 'google'). Defaults to 'digitalpixo'.

    Returns:
        str: The path to the translated document.
    """
    # todo: write an error file
    ext = filename.rsplit('.', 1)[-1]
    file_name = f'{document_id}_input.{ext}'
    input_path = utils.save_temp_file(file, file_name)
    if ext.lower() == 'pdf':
        ext = 'docx'
    temp_folder = utils.get_temp_folder()
    output_path = utils.build_path(temp_folder, f'{document_id}.{ext}')
    language_code = translation.get_language_code(target_language, translation_model)
    if document_model == 'digitalpixo':
        translated_file_path = translation.translate_document(input_path, output_path, target_language, translation_model)
    elif document_model == 'deepl':
        deepl_translate_document(input_path, output_path, language_code)
        translated_file_path = output_path
    elif document_model == 'google':
        google_translate_document(input_path, output_path, language_code)
        translated_file_path = output_path
    else:
        raise ValueError(f"Unsupported document model: {document_model}")    
    return translated_file_path

def request_translate_document(file: bytes, filename: str, ext: str, document_id: str = None, target_language: str = 'English', translation_model: str = 'deepl', document_model: str = 'digitalpixo') -> str:
    thread = threading.Thread(target=translate_document, args=[file, filename, document_id, target_language, translation_model])
    thread.start()

def get_translated_document(document_id: str = None):
    # todo: look for error file
    output_path = utils.get_temp_file_by_id(document_id)        
    if output_path is None:
        return {'status': 'in progress'}
    else:
        if CLEAN_FILES:
            utils.launch_Files_cleaning(document_id)
        return output_path