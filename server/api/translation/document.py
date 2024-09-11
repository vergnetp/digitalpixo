import uuid
import mimetypes
from typing import Union, Optional
from fastapi.responses import FileResponse
from fastapi import HTTPException, UploadFile, File, Form, APIRouter, Depends
import lib.log as logger
import lib.utils as utils
from lib.errors import Error, ApiKeyError
import app.logic.translation as translation
import app.logic.api_key
import app.config

router = APIRouter()

# Set a file size limit (in bytes). For example, 10 MB
MAX_FILE_SIZE = 5 * 1024 * 1024

async def file_size_limit(file: UploadFile = File(...)) -> UploadFile:
    # Read up to max_size + 1 bytes
    contents = await file.read(MAX_FILE_SIZE + 1)
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413, detail=f"File size exceeds {MAX_FILE_SIZE} bytes limit"
        )
    # Seek back to the start so the file can be read again later
    file.file.seek(0)
    return file

def check_api_key_and_return_doc_id(api_key:str):
    """
    Check if the api key exist and if it still has some credit (raise error otherwise)
    Consume one credit.
    Returns a random doc id.
    
    Args:
        api_key (str): The api key

    Returns:
        str: A uuid string
    
    Raises:
        Error: Any connection or internal error   
        ApiKeyError: the key does not exist or no credit allocated for the api key anymore
    """    
    if api_key != app.config.get_admin_token():
        remaining_uses = app.logic.api_key.use_key(api_key)
    doc_id = str(uuid.uuid4())
    return doc_id

@router.post('/document/translate', tags=['document'])
def translate_document(
    file: UploadFile = Depends(file_size_limit), 
    api_key: str = Form(...), 
    target_language: str = Form(...), 
    translation_model: str = Form(...),
    delete_only: bool = Form(...)
) -> dict:
    """
    Translates a document file to the specified target language.

    Args:
        file (UploadFile): The file to translate.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Wether to delete the text only

    Returns:
        FileResponse: The result as a FileResponse.
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        output_path = translation.translate_document(file.file.read(), file.filename, doc_id, target_language, translation_model, document_model='digitalpixo', delete_only=delete_only)
        media_type = utils.get_mime_type(output_path)
        return FileResponse(output_path, media_type=media_type)
    except ApiKeyError as err:
        raise HTTPException(status_code=403, detail=err.description)
    except Exception as e:
        logger.logError(f"Translation error: {e}")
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
    Asynchronously requests the translation of a document.

    Args:
        file (UploadFile): The file to translate.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Wether to delete the text only

    Returns:
        dict: A dictionary containing the document ID.
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        translation.request_translate_document(file.file.read(), file.filename, doc_id, target_language, translation_model, document_model='digitalpixo', delete_only=delete_only)
        return {'document_id': doc_id}
    except ApiKeyError as err:
        raise HTTPException(status_code=403, detail=err.description)
    except Exception as e:
        logger.logError(f"Request translation error: {e}")
        raise HTTPException(status_code=500, detail="An internal error occurred. Please try again later.")

@router.post('/document/get_translation', tags=['document'])
def get_translation_status(document_id: str) -> dict:
    """
    Checks the status of a document translation.

    Args:
        document_id (str): The ID of the document being translated.

    Returns:
        dict/FileResponse: A dictionary containing the translation status or the file result if completed.
    """
    try:
        response = translation.get_translated_document(document_id)
        if response.get('status') == 'done':
            file_path = response.get('result', None)
            if file_path is None:
                raise Error(None, f'Could not find the translated document {document_id}') 
            media_type = utils.get_mime_type(file_path)           
            return FileResponse(file_path, media_type=media_type)
        return {'status': 'in progress'}
    except Exception as e:
        logger.logError(f"Get translation status error: {e}")
        raise HTTPException(status_code=500, detail="An internal error occurred. Please try again later.")
