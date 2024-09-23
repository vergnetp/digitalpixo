import uuid, os
from fastapi.responses import FileResponse
from fastapi import HTTPException, UploadFile, File, Form, APIRouter, Depends
import lib.log as logger
import lib.translate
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
        logger.error(f"Failed to refund credit for API key {api_key}: {refund_error}")

@router.post('/document/translate', tags=['document'])
def translate_document(
    file: UploadFile = Depends(file_size_limit), 
    api_key: str = Form(...), 
    target_language: str = Form(...), 
    translation_model: str = Form(...),
    delete_only: bool = Form(...),
    email_addresses: str = Form(...)
) -> dict:
    """
    Translate a document file to the specified target language.

    Args:
        file (UploadFile): The file to be translated.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Whether to delete the text only without full translation.
        email_addresses (str): Email addresses (csv) to send the translated document to.

    Returns:
        FileResponse: The translated document as a file response.
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        output_path = translation.translate_document(
            file.file.read(), file.filename, doc_id, target_language, translation_model, 
            document_model='digitalpixo', delete_only=delete_only, email_addresses=email_addresses
        )
        media_type = utils.get_mime_type(output_path)
        return FileResponse(output_path, media_type=media_type, filename=os.path.basename(output_path))
    except ApiKeyError as err:
        raise err
    except Exception as e:       
        safe_refund_credit(api_key)
        raise e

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
    """
    try:
        doc_id = check_api_key_and_return_doc_id(api_key)
        translation.request_translate_document(
            file.file.read(), file.filename, doc_id, target_language, translation_model, 
            document_model='digitalpixo', delete_only=delete_only
        )
        return {'document_id': doc_id}
    except ApiKeyError as err:
        raise err
    except Exception as e:        
        safe_refund_credit(api_key)
        raise e

@router.post('/document/get_translation', tags=['document'])
def get_translation_status(document_id: str) -> dict:
    """
    Check the status of a document translation.

    Args:
        document_id (str): The ID of the document being translated.

    Returns:
        dict/FileResponse: A dictionary with the translation status or the translated file if completed.
   
    """      
    response = translation.get_translated_document(document_id)
    if response.get('status') == 'done':
        file_path = response.get('result')            
        if file_path is None:
            raise Error(None, f"Could not find the translated document {document_id}")
        media_type = utils.get_mime_type(file_path)
        return FileResponse(file_path, media_type=media_type, filename=os.path.basename(file_path))
    return response
    
@router.post('/document/convert_to_pdf', tags=['document'])
def convert_to_pdf(
    file: UploadFile = Depends(file_size_limit)    
) -> dict:
    """
    Convert a document file to the pdf.

    Args:
        file (UploadFile): The file to be translated.
       
    Returns:
        FileResponse: The translated document as a file response.
    """  
    file_content = file.file.read() 
    filename = file.filename  

    # Determine file extension and prepare file paths
    ext = utils.get_file_extension(filename)    
    input_path = utils.save_temp_file(file_content, filename)
    output_path = input_path.replace(ext, 'pdf')
   
    lib.translate.convert_to_pdf(input_path, output_path)

    media_type = utils.get_mime_type(output_path)
    return FileResponse(output_path, media_type=media_type, filename=os.path.basename(output_path))    
    