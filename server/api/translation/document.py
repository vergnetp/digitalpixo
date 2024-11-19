import uuid, os
from io import BytesIO
from fastapi.responses import FileResponse, StreamingResponse
from fastapi import HTTPException, UploadFile, File, Form, APIRouter, Depends
from typing import Optional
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
    email_addresses: Optional[str] = Form(None),
    editable: Optional[bool] = Form(False)
) -> dict:
    """
    Translate a document file to the specified target language.

    Args:
        file (UploadFile): The file to be translated.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Whether to delete the text only without full translation.
        email_addresses (str): A csv string of the email addresses to send the translated document to.
        editable (bool): Wether to return an editable document. Default to False.

    Returns:
        FileResponse: The translated document as a file response.
    """   
    doc_id = check_api_key_and_return_doc_id(api_key)
    def handleError():
        safe_refund_credit(api_key)
    res = translation.translate_document(
        file.file.read(), file.filename, doc_id, target_language, translation_model, 
        document_model='digitalpixo', delete_only=delete_only, email_addresses=email_addresses, editable=editable, api_key=api_key, onError=handleError
    )
    data = res.get('data')
    filename = res.get('filename')
    media_type = utils.get_mime_type(filename)
    return StreamingResponse(
            BytesIO(data),
            media_type=media_type,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    #return FileResponse(data, media_type=media_type, filename=filename)
    

@router.post('/document/request_translation', tags=['document'])
def request_document_translation(
    file: UploadFile = Depends(file_size_limit),
    api_key: str = Form(...), 
    target_language: str = Form(...), 
    translation_model: str = Form(...),
    delete_only: bool = Form(...),
    email_addresses: Optional[str] = Form(None),
    editable: Optional[bool] = Form(False)
) -> dict:
    """
    Asynchronously request the translation of a document.

    Args:
        file (UploadFile): The file to be translated.
        api_key (str): The API key for authentication.
        target_language (str): The target language for translation.
        translation_model (str): The model to use for translation.
        delete_only (bool): Whether to delete the text only without full translation.
        email_addresses (str): A csv string of the email addresses to send the translated document to.
        editable (bool): Wether to return an editable document. Default to False.

    Returns:
        dict: A dictionary containing the document ID.
    """  
    doc_id = check_api_key_and_return_doc_id(api_key)
    def handleError():
        safe_refund_credit(api_key)
    translation.request_translate_document(
        file.file.read(), file.filename, doc_id, target_language, translation_model, 
        document_model='digitalpixo', delete_only=delete_only, email_addresses=email_addresses, editable=editable, api_key=api_key, onError=handleError
    )
    return {'document_id': doc_id}
   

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
        data = response.get('result')            
        filename = response.get('target_file_name')
        media_type = utils.get_mime_type(filename)
        return StreamingResponse(
            BytesIO(data),
            media_type=media_type,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
        #return FileResponse(file_path, media_type=media_type, filename=os.path.basename(file_path))
    if response.get('status') == 'error':
        response['detail'] = 'Internal Error'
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
    output_path = utils.build_path(utils.get_temp_folder(),filename.replace(ext, 'pdf'))
   
    pdf = lib.translate.convert_to_pdf(file_content, output_path)

    media_type = utils.get_mime_type('.pdf')
    return StreamingResponse(
        BytesIO(pdf),
        media_type=media_type,
        headers={"Content-Disposition": f"attachment; filename={os.path.basename(output_path)}"}
    )
    #return FileResponse(output_path, media_type=media_type, filename=os.path.basename(output_path))    
    