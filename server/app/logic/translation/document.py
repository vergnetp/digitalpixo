import os
import json
import threading
import uuid

import lib.log as logger
from lib.errors import Error
import lib.secrets as secrets
import lib.utils as utils
import lib.translate as translation
import app.config as config
import lib.encrypt as secure

# Global Constants
TEMP_FILES = {}
TIMEOUT_SECONDS = 300  # File expires after 5 minutes


# Utility Function
def delete_temp_file(file_id):
    """
    Removes a temporary file from memory/disk after a timeout.
    """
    try:
        ob = TEMP_FILES.pop(file_id, None)
        if ob and ob.get("path") and os.path.exists(ob["path"]):            
            secure.delete_file_securely(ob["path"])
    except Exception as e:
        raise Error(e)


# Translation Functions
def translate_document(
    file_content: bytes,
    filename: str,
    document_id: str = None,
    target_language: str = "English",
    translation_model: str = "deepl",
    document_model: str = "digitalpixo",
    delete_only: bool = False,
    email_addresses: str = None,
    editable: bool = False,
    api_key: str = None,
    onError=None,
    password=None,
) -> dict:
    """
    Translates a document into the specified language using the chosen model.

    Args:
        file_content (bytes): Binary content of the file.
        filename (str): Original file name.
        document_id (str, optional): Unique ID for the document.
        target_language (str, optional): Target language for translation.
        translation_model (str, optional): Translation model to use.
        document_model (str, optional): Processing model for the document.
        delete_only (bool, optional): Whether to delete the text only.
        email_addresses (str, optional): CSV list of email addresses for notifications.
        editable (bool, optional): Whether the result should be editable.
        api_key (str, optional): API key for authentication.
        onError (function, optional): Callback function for error handling.
        password (str, optional): Encryption password.

    Returns:
        dict: Translated data and file name.
    """
    try:
        print('############## 1 ##############')
        # Setup and Profiling
        profiler = utils.Pofiler()
        profiler.start_profiling()

        document_id = document_id or str(uuid.uuid4())
        password = password or str(uuid.uuid4())

        ext = utils.get_file_extension(filename)
        output_ext = "docx" if editable and ext.lower() == "pdf" else ext
        target_file_name = filename.replace(f'.{ext}', f"_{target_language}.{output_ext}")

        print('############## 2 ##############')

        # Translation Status Initialization
        translation_status = {
            "id": document_id,
            "file_name": filename,
            "target_language": target_language,
            "translation_model": translation_model,
            "api_key": api_key,
            "target_file_name": target_file_name,
            "result": None,
            "error": None,
            "start_time": utils.get_now(),
            "end_time": None,
            "status": "in progress",
            "progress": 10,
            "email_addresses": email_addresses,
            "email_status": None,
        }
        store = config.get_store()
        store.save_entity(store.translation, translation_status)

        print('############## 3 ##############')

        # Update Progress
        def update_progress(percent, status=None, error=None, result=None, end_time=None):
            translation_status.update(
                {
                    "progress": percent,
                    "status": status,
                    "error": error,
                    "result": result,
                    "end_time": end_time,
                }
            )
            store.save_entity(store.translation, translation_status)

        # Translation Logic
        language_code = translation.get_language_code(target_language, translation_model)
        if document_model == "digitalpixo":
            data = translation.translate_document(
                file_content,
                None,
                target_language,
                translation_model,
                delete_only,
                onProgressChanged=update_progress,
                editable=editable,
                ext="." + ext,
            )
        else:
            input_path = secure.save_temp(file_content)
            output_path = utils.build_path(utils.get_temp_folder(), f"{document_id}.{output_ext}")
            if document_model == "deepl":
                deepl_translate_document(input_path, output_path, language_code, delete_only)
            elif document_model == "google":
                google_translate_document(input_path, output_path, language_code, delete_only)
            else:
                raise ValueError(f"Unsupported document model: {document_model}")
            with open(output_path, "rb") as f:
                data = f.read()
            secure.delete_file_securely(input_path)
            secure.delete_file_securely(output_path)

        print('############## 4 ##############')

        # Email Notification (if applicable)
        if email_addresses:
            threading.Thread(
                target=_send_email,
                args=[email_addresses, filename, data, target_file_name],
            ).start()

        # Save Result
        save_file = not utils.can_file_fit_in_memory(30) # serialize if less than 30MB memory left
        print(f'############## 5 serialization: {save_file} ##############')
        output_path = secure.save_temp(data, password) if save_file else "memory"
        encrypted_data = None if save_file else secure.encrypt(data, password)

        TEMP_FILES[document_id] = {
            "path": output_path,
            "data": encrypted_data,
            "password": password,
            "filename": target_file_name,
            "timer": threading.Timer(TIMEOUT_SECONDS, delete_temp_file, args=[document_id]),
        }
        TEMP_FILES[document_id]["timer"].start()

        update_progress(100, "done", result=output_path, end_time=utils.get_now())
        return {"data": data, "filename": target_file_name}

    except Exception as e:
        if onError:
            onError()
        update_progress(100, "error", str(e), end_time=utils.get_now())
        raise Error(e, f"Error translating document {filename} (ID: {document_id})")
 
def _send_email(email, original_filename, file, attached_file_name):
    """
    Sends the translated document via email.
    """
    import lib.email as emailer

    subject = f"DigitalPixo - Translation of '{original_filename}'"
    text = f"Your translation of '{original_filename}' is attached.\n\nWarm regards,\nDigitalPixo Team"
    html = None

    try:
        with open(utils.build_path(utils.get_root(), "server", "app", "config", "translation.html")) as f:
            html = f.read().replace("[filename]", original_filename)
    except FileNotFoundError:
        pass

    try:
        emailer.send_email(
            subject, text=text, html=html, recipients=email.split(","), attached_file=file, attached_file_name=attached_file_name
        )
        logger.log(f'Email sent with translated document ({attached_file_name}) to {email}')
    except Exception as e:
        logger.error(Error(e, f"Failed to send email for '{original_filename}'"))


def request_translate_document(
    file_content: bytes,
    filename: str,
    document_id: str = None,
    target_language: str = "English",
    translation_model: str = "deepl",
    document_model: str = "digitalpixo",
    delete_only: bool = False,
    email_addresses: str = None,
    editable: bool = False,
    api_key: str = None,
    onError=None,
) -> None:
    """
    Requests document translation asynchronously by creating a new thread.

    Args:
        file_content (bytes): Binary content of the file.
        filename (str): Original filename of the document.
        document_id (str, optional): Document ID for reference. Defaults to None.
        target_language (str, optional): Target translation language. Defaults to "English".
        translation_model (str, optional): Translation model. Defaults to "deepl".
        document_model (str, optional): Document processing model. Defaults to "digitalpixo".
        delete_only (bool): Whether to delete text only. Defaults to False.
        email_addresses (str): CSV of email addresses to send translated files. Defaults to None.
        editable (bool): Whether to keep the result editable (e.g., DOCX for PDFs). Defaults to False.
        api_key (str): API key for authentication. Defaults to None.
        onError (function): Function to handle errors. Defaults to None.
    """
    # Create and start a new thread for document translation
    thread = threading.Thread(
        target=translate_document, 
        args=(file_content, filename, document_id, target_language, translation_model, document_model, delete_only, email_addresses, editable, api_key, onError)
    )
    thread.start()
    
def get_translated_document(document_id: str = None) -> dict:
    """
    Retrieves the translated document or its translation status.

    Args:
        document_id (str, optional): The ID of the document to retrieve. Defaults to None.

    Returns:
        dict: A dictionary containing the status and, if completed, the translated document.

    Raises:
        Error: If any issue arises while processing the request.
    """
    try:
        # Validate input
        if not document_id:
            raise ValueError("No document ID provided.")

        # Fetch translation status from the store
        store = config.get_store()
        translation_status = store.get_entity(store.translation, document_id)

        if translation_status is None:
            return {'status': 'not started'}

        # Check translation status
        status = translation_status.get('status', None)
        if status == 'done':
            # Retrieve temporary file information
            ob = TEMP_FILES.get(document_id, None)
            if not ob:
                raise Exception(f"Document {document_id} not found in memory dictionary.")

            # Decrypt file content
            password = ob.get('password')
            raw = None
            if ob.get('data'):
                raw = ob.get('data')
            elif ob.get('path') and os.path.exists(ob.get('path')):
                with open(ob.get('path'), 'rb') as f:
                    raw = f.read()

            if not raw:
                raise Exception(f"Raw data for document {document_id} is unavailable.")

            data = secure.decrypt(raw, password)
            translation_status['result'] = data

            # Clean up temporary files
            delete_temp_file(document_id)

        return translation_status

    except Exception as e:
        # Wrap and re-raise exception with additional context
        raise Error(e, f"Error getting status for the document (ID: {document_id})")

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
