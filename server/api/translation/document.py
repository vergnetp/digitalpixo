from typing import Union
from fastapi.responses import FileResponse
from fastapi import HTTPException
from fastapi import  UploadFile, File, Form
import json
import threading, os
import lib.log as logger
from lib.errors import Error, ApiKeyError
import lib.secrets as secrets
import lib.utils as utils
import lib.translate as translation
import api.translation.common as common
from pydantic import BaseModel

from fastapi import APIRouter

router = APIRouter()

# Wether to clean the input/output files:
CLEAN_FILES = False
# Wether to use deepl only for docuemnt translation (as of 08/2024, th ebeta version of Google is brocken)
GOOGLE_IS_BROKEN = True

def _google_translate(input_path: str, output_path: str, language_code: str, mime_type: str='application/pdf'):    
    with open(secrets.get_google_credentials_path(),'r') as f:
        txt = f.read()
        js = json.loads(txt)
        project_id = js.get('project_id', None)
    os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = secrets.get_google_credentials_path()
    from google.cloud import translate_v3beta1 as translate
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
    with open(output_path, 'wb') as f:
        f.write(response.document_translation.byte_stream_outputs[0])

def _deepl_translate(input_path: str, output_path: str, language_code: str):
    import deepl
    translator=deepl.Translator(secrets.get_deepL_key())
    translator.translate_document_from_filepath(input_path, output_path, target_lang=language_code)

def _save_file(file: UploadFile, document_id: str):
    filename = file.filename   
    ext = filename.split('.')[1]
    file_name = f'{document_id}_input.{ext}'
    saved_path = utils.save_temp_file(file.file, file_name)
    return (saved_path, ext)

def _translate(input_path: str, ext: str, doc_id: str=None, target_language: str='English', translation_model: str='deepl'):    
    # prepare some variables
    if ext == 'pdf':
        ext = 'docx'
    temp_folder = utils.get_temp_folder()
    output_path = utils.build_path(temp_folder, f'{doc_id}.{ext}') 
    language_code = common.get_language_code(target_language, translation_model)
    return translation.translate_document(input_path, output_path, target_language, translation_model)
    # use the model to translate and save the output file
    if translation_model == 'deepl':
        _deepl_translate(input_path, output_path, language_code)
    if translation_model == 'google':
        _google_translate(input_path, output_path, language_code)
 

@router.post('/document/translate', tags=['document'])
def translate(file:UploadFile = File(), api_key:str=Form(), target_language:str=Form(), translation_model:str=Form()):
    try:
        print(translation_model)
        doc_id = common.check_api_key_and_return_doc_id(api_key)
        input_path, ext = _save_file(file, doc_id)
        _translate(input_path, ext, doc_id, target_language, translation_model)
        output_path = utils.get_temp_file_by_id(doc_id)
        if output_path is None:
            raise Error(None, f'{doc_id} cannot be found')
        if CLEAN_FILES:
            common.launch_Files_cleaning(doc_id)
        return {'status':'done','result':FileResponse(output_path)}
    except ApiKeyError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

@router.post('/document/request_translation', tags=['document'])
def document_request_translation(file: UploadFile=File(), api_key: str=Form(), target_language: str=Form(), translation_model: str=Form()):
    try:        
        doc_id = common.check_api_key_and_return_doc_id(api_key)
        input_path, ext = _save_file(file, doc_id)
        thread = threading.Thread(target=_translate, args=[input_path, ext, doc_id, target_language, translation_model])
        thread.start()
        return {'document_id': doc_id}             
    except ApiKeyError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

@router.post('/document/get_translation', tags=['document'])
def document_get_translation(document_id:str):
    try:
        output_path = utils.get_temp_file_by_id(document_id)        
        if output_path is None:
            return {'status': 'in progress'}
        else:
            if CLEAN_FILES:
                common.launch_Files_cleaning(document_id)
            return FileResponse(output_path)
    except Exception as e:
        logger.logError(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")

