from typing import Union
from fastapi.responses import FileResponse
from fastapi import HTTPException
from fastapi import  UploadFile, File, Form
import lib.log as logger
from lib.errors import Error, ApiKeyError
import api.translation.common as common
import app.logic.translation as translation
from pydantic import BaseModel

from fastapi import APIRouter

router = APIRouter()


@router.post('/document/translate', tags=['document'])
def translate(file:UploadFile = File(), api_key:str=Form(), target_language:str=Form(), translation_model:str=Form()):
    try:
        doc_id = common.check_api_key_and_return_doc_id(api_key) 
        output_path = translation.translate_document(file.file, file.filename, doc_id, target_language, translation_model, 'digitalpixo')
        return {'status':'done', 'result': FileResponse(output_path)}
    except ApiKeyError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

@router.post('/document/request_translation', tags=['document'])
def document_request_translation(file: UploadFile=File(), api_key: str=Form(), target_language: str=Form(), translation_model: str=Form()):
    try:        
        doc_id = common.check_api_key_and_return_doc_id(api_key)
        translation.request_translate_document(file.file, file.filename, doc_id, target_language, translation_model, 'digitalpixo')
        return {'document_id': doc_id}             
    except ApiKeyError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

@router.post('/document/get_translation', tags=['document'])
def document_get_translation(document_id:str):
    try:
        response = translation.get_translated_document(document_id)
        if response.get('status', None) == 'done':
            return {'status':'done', 'result': FileResponse(response.get('result', None))}
        else:
            return {'status': 'in progress'}   
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")
