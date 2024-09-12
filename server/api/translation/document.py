import uuid
from fastapi.responses import FileResponse
from fastapi import HTTPException, UploadFile, File, Form, APIRouter, Depends
import lib.log as logger
import lib.utils as utils
from lib.errors import Error, ApiKeyError
import app.logic.translation as translation
import app.logic.api_key
import app.config

router = APIRouter()

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB file size limit

async def file_size_limit(file: UploadFile = File(...)) -> UploadFile:
    """
    Ensure the uploaded file size is within the allowed limit.

    Args:
        file (UploadFile): The file being uploaded.

    Returns:
        UploadFile: The original file if size is within the allowed limit.

    Raises:
        HTTPException: If the file exceeds the size limit.
    """
    contents = await file.read(MAX_FILE_SIZE + 1)
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413, detail=f"File size exceeds {MAX_FILE_SIZE} bytes limit"
        )
    file.file.seek(0)  # Reset the file pointer for future reads
    return file

def check_api_key_and_return_doc_id(api_key: str) -> str:
    """
    Check API key validity, consume a credit, and generate a document ID.

    Args:
        api_key (str): The API key provided by the user.

    Returns:
        str: A randomly generated document ID (UUID).

    Raises:
        Error: Any connection or internal error 
        ApiKeyError: If the API key is invalid or has no remaining credits.
    """
    if api_key != app.config.get_admin_token():
        app.logic.api_key.use_key(api_key)
    return str(uuid.uuid4())

def safe_log_error(message: str):
    """
    Log an error message, ensuring no failure interrupts the main process.

    Args:
        message (str): The error message to log.

    If logging fails, it is silently handled to avoid further disruption.
    """
    try:
        logger.logError(message)
    except Exception as log_error:
        print(f"Logging failed: {log_error}, Original message: {message}")

def safe_refund_credit(api_key: str):
    """
    Attempt to refund credit, logging any failure.

    Args:
        api_key (str): The API key for which the credit is to be refunded.

    If the refund fails, the error is logged but does not stop the main flow.
    """
    try:
        app.logic.api_key.refund_credit(api_key)
    except Exception as refund_error:
        safe_log_error(f"Failed to refund credit for API key {api_key}: {refund_error}")

@router.post('/document/translate', tags=['document'])
def translate_document(
    file: UploadFile = Depends(file_size_limit), 
    api_key: str = Form(...), 
    target_language: str = Form(...), 
    translation_model: str = Form(...),
    delete_only: bool = Form(...)
) -> dict:
    """
    Translate a document file to the specified target language.

    Args:
        file (UploadFile): The file to be translated.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Whether to delete the text only without full translation.

    Returns:
        FileResponse: The translated document as a file response.

    Raises:
        HTTPException: If the translation fails or an internal error occurs.
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        output_path = translation.translate_document(
            file.file.read(), file.filename, doc_id, target_language, translation_model, 
            document_model='digitalpixo', delete_only=delete_only
        )
        media_type = utils.get_mime_type(output_path)
        return FileResponse(output_path, media_type=media_type)
    except ApiKeyError as err:
        raise HTTPException(status_code=403, detail=err.description)
    except Exception as e:
        safe_log_error(f"Translation error: {e}")
        safe_refund_credit(api_key)
        raise HTTPException(status_code=500, detail="An internal error occurred. Please try again later.")

@router.post('/document/request_translation', tags=['document'])
def request_document_translation(
    file: UploadFile = Depends(file_size_limit), 
    api_key: str = Form(...), 
    target_language: str = Form(...), 
    translation_model: str = Form(...),
    delete_only: bool = Form(...)
) -> dict:
    """
    Asynchronously request the translation of a document.

    Args:
        file (UploadFile): The file to be translated.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Whether to delete the text only without full translation.

    Returns:
        dict: A dictionary containing the document ID.

    Raises:
        HTTPException: If the translation request fails or an internal error occurs.
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        translation.request_translate_document(
            file.file.read(), file.filename, doc_id, target_language, translation_model, 
            document_model='digitalpixo', delete_only=delete_only
        )
        return {'document_id': doc_id}
    except ApiKeyError as err:
        raise HTTPException(status_code=403, detail=err.description)
    except Exception as e:
        safe_log_error(f"Request translation error: {e}")
        safe_refund_credit(api_key)
        raise HTTPException(status_code=500, detail="An internal error occurred. Please try again later.")

@router.post('/document/get_translation', tags=['document'])
def get_translation_status(document_id: str) -> dict:
    """
    Check the status of a document translation.

    Args:
        document_id (str): The ID of the document being translated.

    Returns:
        dict/FileResponse: A dictionary with the translation status or the translated file if completed.

    Raises:
        HTTPException: If the status retrieval fails or an internal error occurs.
    """
    try:
        response = translation.get_translated_document(document_id)
        if response.get('status') == 'done':
            file_path = response.get('result')
            if not file_path:
                raise Error(None, f"Could not find the translated document {document_id}")
            media_type = utils.get_mime_type(file_path)
            return FileResponse(file_path, media_type=media_type)
        return {'status': 'in progress'}
    except Exception as e:
        safe_log_error(f"Get translation status error: {e}")
        raise HTTPException(status_code=500, detail="An internal error occurred. Please try again later.")
