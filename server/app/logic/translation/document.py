import json, time, uuid
import threading, os
import lib.log as logger
from lib.errors import Error, ApiKeyError
import lib.secrets as secrets
import lib.utils as utils
import lib.translate as translation
import app.config as config

# Wether to clean the input/output files:
CLEAN_FILES = False

def google_translate_document(input_path: str, output_path: str, language_code: str, mime_type: str = 'application/pdf', delete_only: bool=False):
    """
    NOT WORKING
    Translates a document using Google Cloud Translation API and saves the translated document.

    Notes:
        * As of 08/2024, the beta version of Google does not work.
        * Keeping this code in case this get fixed.

    Args:
        input_path (str): Path to the input document to be translated.
        output_path (str): Path where the translated document will be saved.
        language_code (str): Language code to translate the document to (e.g., 'en' for English).
        mime_type (str): MIME type of the document. Defaults to 'application/pdf'.
        delete_only (bool): Wether to delete the text only. Defaults to False.

    Returns:
        None: The translated document is saved to the specified output file path.
    """
    if delete_only:
        with open(output_path, 'w') as f:
            f.write('')
            return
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

def deepl_translate_document(input_path: str, output_path: str, language_code: str, delete_only: bool=False):
    """
    Translates a document using DeepL API and saves the translated document.

    Args:
        input_path (str): Path to the input document to be translated.
        output_path (str): Path where the translated document will be saved.
        language_code (str): Language code to translate the document to (e.g., 'EN' for English).
        delete_only (bool): Wether to delete the text only. Defaults to False.

    Returns:
        None: The translated document is saved to the specified output file path.
    """
    if delete_only:
        with open(output_path, 'w') as f:
            f.write('')
            return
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

def translate_document(
    file_content: bytes, 
    filename: str,
    document_id: str=None, 
    target_language: str = 'English', 
    translation_model: str = 'deepl', 
    document_model: str = 'digitalpixo',
    delete_only: bool=False,
    email_addresses: str=None
) -> str:
    """
    Translates a document file to the specified target language using the specified translation model.

    Notes:
    * If all goes well, the output is dumped as temp/{document_id}.{utils.get_file_extension(filename)}.
    * Any error will be logged into temp/{document_id}_error.log and raised again.
    * Status and error are also persisted inthe store, in background thread (not blocking, exception safe)

    Args:
        file_content (bytes): The binary content of the file to be translated.
        filename (str): The original filename of the document.        
        document_id (str, optional): The document ID used for naming the temporary files. Defaults to None.
        target_language (str, optional): The language to translate the document into. Defaults to 'English'.
        translation_model (str, optional): The translation model to use ('deepl', 'google', etc.). Defaults to 'deepl'.
        document_model (str, optional): The document processing model to use ('digitalpixo', 'deepl', 'google'). Defaults to 'digitalpixo'.
        delete_only (bool): Wether to delete the text only. Defaults to False.
        email_addresses (str): A csv list of email addresses to send the translated document to. Defaults to None.

    Returns:
        str: The path to the translated document.
    """
    with config.get_store() as store:
        try:       

            if document_id is None:
                import uuid
                document_id = str(uuid.uuid4())

            translation_status={'id': document_id, 'file_name': filename, 'target_language': target_language, 'translation_model': translation_model, 'output_path': None, 'error': None, 'start_time': utils.get_now(), 'end_time': None, 'status': 'started', 'progress': 1, 'email_addresses': email_addresses, 'email_status': None}
            store.save_entity('translations', translation_status, background=False)

            def handleProgressChanged(percent, status=None, error=None):
                translation_status['progress'] = percent                
                translation_status['status'] = status
                translation_status['error'] = error
                store.save_entity('translations', translation_status)

            # Determine file extension and prepare file paths
            ext = utils.get_file_extension(filename)
            file_name = f'{document_id}_input.{ext}'
            input_path = utils.save_temp_file(file_content, file_name)

            # Convert PDF to DOCX for processing
            if ext.lower() == 'pdf':
                ext = 'docx'
            
            handleProgressChanged(10)

            # Define output path
            temp_folder = utils.get_temp_folder()
            output_path = utils.build_path(temp_folder, f'{document_id}.{ext}')

            # Get language code
            language_code = translation.get_language_code(target_language, translation_model)

            # Translate the document using the specified model
            if document_model == 'digitalpixo':
                translation.translate_document(input_path, output_path, target_language, translation_model, delete_only, onProgressChanged=handleProgressChanged)
            elif document_model == 'deepl':
                deepl_translate_document(input_path, output_path, language_code, delete_only)            
            elif document_model == 'google':
                google_translate_document(input_path, output_path, language_code, delete_only)            
            else:
                raise ValueError(f"Unsupported document model: {document_model}")
            
            handleProgressChanged(90)

            if not os.path.exists(output_path):
                raise FileNotFoundError(f'{output_path} not found')
            
            def _sendEmail(email, original_filename, file_path):
                import lib.email as emailer     
                import app.config as config                  
                subject = f'DigitalPixo - Your translation of "{original_filename}"'
                text = f"""Please find attached the translation of "{original_filename}".\n\n
                Warm regards,\n\n
                The DigitalPixo Team\n"""
                html = None
                try:
                    with open(utils.build_path(utils.get_root(), 'server', 'app', 'config', 'translation.html')) as f:
                        html = f.read()
                        html = html.replace('[filename]', original_filename).replace('[domain]', config.get_website_domain())
                except:
                    pass
                try:
                    emailer.send_email(subject, text=text, html=html, recipients=email.split(','), attached_file_path=file_path)
                except Exception as e:             
                    logger.error(Error(e, f'Could not send the email with the translation to the customer. Original {original_filename}'))
            

            if not email_addresses is None:
                thread = threading.Thread(target=_sendEmail, args=[email_addresses, filename, output_path])
                thread.start()

            handleProgressChanged(100)

            return output_path
    
        except Exception as e:
            # Log the error to a file
            error_name = f'{document_id}_error.log'
            error_path = utils.build_path(utils.get_temp_folder(), error_name)
            with open(error_path, 'w') as f:
                f.write(f"Error translating document: {str(e)}")
            handleProgressChanged(100, ' error', str(e))
            # Re-raise the exception for the calling function to handle
            raise Error(e, f'Error translating document for {filename}, and id {document_id}')

def request_translate_document(
    file_content: bytes, 
    filename: str,
    document_id: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'deepl', 
    document_model: str = 'digitalpixo',
    delete_only: bool=False,
    email_addresses: str=None
) -> None:
    """
    Asynchronously requests the translation of a document by running the translation process in a separate thread.

    Notes:
        * If all goes well, the output is dumped as temp/{document_id}.{utils.get_file_extension(filename)}.
        * Any error will be logged into temp/{document_id}_error.log and raised again.

    Args:
        file_content (bytes): The binary content of the file to be translated.
        filename (str): The original filename of the document.
        ext (str): The file extension.
        document_id (str, optional): The document ID. Defaults to None.
        target_language (str, optional): The target language. Defaults to 'English'.
        translation_model (str, optional): The translation model. Defaults to 'deepl'.
        document_model (str, optional): The document processing model. Defaults to 'digitalpixo'.
        delete_only (bool): Wether to delete the text only. Defaults to False.
        email_addresses (str): A csv list of email addresses to send the translated document to. Defaults to None.
    """
    # Create and start a new thread for document translation
    thread = threading.Thread(
        target=translate_document, 
        args=(file_content, filename, document_id, target_language, translation_model, document_model, delete_only, email_addresses)
    )
    thread.start()

def get_translated_document(document_id: str = None) -> dict:
    """
    Retrieves the translated document and sends {'status': 'done', 'result': path_to_the_file} or {'status': 'in progress'} if the file is not ready.
    
    Raises an error if temp/{document_id}_error.log exist.

    Args:
        document_id (str, optional): The document ID. Defaults to None.

    Returns:
        dict: A dictionary containing the status and result (if completed).
    """
    # Check for error log
    error_name = f'{document_id}_error.log'
    error_path = utils.build_path(utils.get_temp_folder(), error_name)

    if os.path.exists(error_path):
        with open(error_path, 'r') as f:
            error = f.read()
            raise Exception(f"Error during translation: {error}")

    # Check if translation is complete
    output_path = utils.get_temp_file_by_id(document_id)
    
    if output_path is None:
        return {'status': 'in progress'}
    
    # Optionally clean up files after translation is done
    if CLEAN_FILES:
        utils.launch_files_cleaning(document_id)
    
    return {'status': 'done', 'result': output_path}
