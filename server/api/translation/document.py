from typing import Union
from fastapi.responses import FileResponse
from fastapi import Request, HTTPException
from fastapi import  UploadFile, File, Form
import google.cloud.translate_v2
from pydantic import BaseModel
import uuid, shutil
import json
import datetime as dt
import time, threading, os, multiprocessing
import multiprocessing.pool
from concurrent.futures import ThreadPoolExecutor
import cv2, PIL
import numpy as np
import lib.image.process as im
import lib.image.ocr as ocr
import lib.translate.text as trans
from lib.log import log, logError, debug
from lib.errors import NoCreditError
import lib.secrets as secrets
import lib.utils as utils
import app.logic.api_key
from google.cloud import translate_v2

from fastapi import APIRouter

router = APIRouter()

@router.post('/document/translate', tags=['document'])
def translate(file:UploadFile = File(),api_key:str=Form(),target_language:str=Form(),translation_model:str=Form()):
    details = utils.get_language_details(target_language)    
    my_id = 'test'# _prepare_translate(api_key)
    ext = file.filename.split('.')[1]
    input_path = 'trunk/server/resources/files/temp/{0}_input.{1}'.format(my_id, ext) 
    output_path = 'trunk/server/resources/files/temp/{0}.{1}'.format(my_id, ext)    
    with open(input_path, 'w+b') as f:
        shutil.copyfileobj(file.file, f)
    if False:
        project_id = 'robinchess-3bfb1'
        abr = details.get('google', None)
        os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = secrets.get_google_credentials_path()
        from google.cloud import translate_v3beta1 as translate
        client = translate.TranslationServiceClient()
        location = "global"
        parent = f"projects/{project_id}/locations/{location}"
        with open(input_path, "rb") as document:
            document_content = document.read()
        document_input_config = {
            "content": document_content,
            "mime_type": "application/pdf",
        }
        response = client.translate_document(
            request={
                "parent": parent,
                "target_language_code": abr,
                "document_input_config": document_input_config,
            }
        )
        with open(output_path, 'wb') as f:
            f.write(response.document_translation.byte_stream_outputs[0])        
    else:
        abr = details.get('deepl', None)
        import deepl
        translator=deepl.Translator(secrets.get_deepL_key())
        translator.translate_document_from_filepath(input_path, output_path, target_lang=abr)
    return FileResponse(output_path,filename='{0}.{1}'.format(my_id, ext),media_type='application/pdf' )

@router.post('/document/request_translation', tags=['document'])
def document_request_translation(file:UploadFile = File(),api_key:str=Form(),target_language:str=Form(),translation_model:str=Form()):
    my_id = 'test'# _prepare_translate(api_key)
    ext = file.filename.split('.')[1]
    path = 'trunk/server/resources/files/temp/{0}.{1}'.format(my_id, ext)    
    with open(path, 'w+b') as f:
        shutil.copyfileobj(file.file, f)
    f=open(path,'rb')

    
    form={'target_lang':(None,'DE'),'file':(file.filename,file.file,'text/plain')}
    #print(json.dumps(form))
    try:
        import deepl
        translator=deepl.Translator(secrets.get_deepL_key())
        translator.translate_document_from_filepath(
        path,
        'trunk/server/resources/files/temp/pff.pdf',
        target_lang="FR",
        formality="less"
    )
        ret=translator.translate_document_upload(f,target_lang='FR',filename='res.pdf')
        #ret = requests.post('https://api.deepl.com/v2/document',data=form,headers={'Authorization':'DeepL-Auth-Key {0}'.format(secrets.get_deepL_key())})
        print(ret)
        return ret.json()
    except Exception as e:
        print('error')
        return {'err':str(e)}

@router.post('/document/get_translation', tags=['document'])
def document_get_translation(document_id:str):
    def _delete(img_name):
        os.remove(img_name)
    temp_folder = 'trunk/server/resources/files/temp'
    img_name = '{0}/{1}.png'.format(temp_folder, document_id)
    thread = threading.Thread(target=_delete, args=[img_name])
    if os.path.exists(img_name):        
        return FileResponse(img_name)       
    else:
        return {'status':'in progress'}

