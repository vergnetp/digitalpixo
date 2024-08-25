from typing import Union
from fastapi.responses import FileResponse
from fastapi import Request, HTTPException
from fastapi import  UploadFile, File, Form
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
import app.logic.api_key

from fastapi import APIRouter

router = APIRouter()

@router.post('/document/request_translation')
def document_request_translation(file:UploadFile = File(),api_key:str=Form(),target_language:str=Form(),translation_model:str=Form()):
    my_id = 'test'# _prepare_translate(api_key)
    ext = file.filename.split('.')[1]
    path = 'trunk/server/resources/files/temp/{0}.{1}'.format(my_id, ext)    
    with open(path, 'w+b') as f:
        shutil.copyfileobj(file.file, f)
    f=open(path,'rb')
    import requests
    import lib.secrets as secrets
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

@router.post('/document/get_translation')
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

