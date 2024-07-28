from typing import Union
from fastapi.responses import FileResponse
import uuid
import datetime as dt
import time
#import cv2
#import lib.image.process as im
#import lib.image.ocr as ocr
import lib.translate.text as trans
from lib.log import log

from fastapi import APIRouter

router = APIRouter()

@router.get("/image/grayscale",tags=["image"])
def grayscale(image64: str=''):      
    #img = im.read('app/server/api/image/Olga.jpg')   
    #if image64!='':
    #    img = im.string_to_cv(image64) 
    #res_img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    #st = im.cv_to_string(res_img)
    return 'st'

@router.get("/image/translate",tags=["image"])
def translate(image64: str='', source_language: str='en',target_language: str='en', translation_model: str='google', accuracy_threshold: int=0.72, return_file: bool=True):
    ocr_time = 0
    trans_time = 0
    img_time = 0
    start_time = dt.datetime.now()
    #if image64=='':        
        #img=im.read('app/server/api/image/test.jpg') 
    #else:
        #img = im.string_to_cv(image64)
    segments = ''#ocr.MODELS.get_text(img, ocr.MODELS.KERASOCR, source_language, debug=False)
    time_elapsed = dt.datetime.now() - start_time
    log('Time elapsed: {0}'.format(time_elapsed))
    start_time = dt.datetime.now()
    for segment in segments:
        box = segment[1]
        start = time.time()
        #cropped_img= im.crop_image(img, box, margin=3)
        img_time += (time.time() - start)   
        start = time.time()           
        original_text = ''#ocr.MODELS.get_best_first_segment_text(cropped_img, accuracy_threshold)
        ocr_time += (time.time() - start)        
        if original_text is not None:
            start = time.time()
            #img = im.remove_text_from_box(img, box, margin=3)
            img_time += (time.time() - start) 
            start = time.time() 
            translated_text = trans.translate_text(original_text, target_language=target_language, model=translation_model)
            trans_time += (time.time() - start) 
            start_time = dt.datetime.now()
            #img = im.add_text_in_box(img, translated_text, box)
            img_time += (time.time() - start)
    img_name = 'app/images/{0}.jpg'.format(uuid.uuid4())
    #im.save_image(img, img_name)    
    time_elapsed = dt.datetime.now() - start_time
    log('OCR run time: {0}'.format(ocr_time))
    log('Image processing time: {0}'.format(img_time))
    log('Translation run time: {0}'.format(trans_time))
    if return_file:
        return FileResponse(img_name)
    else:
        #st = im.cv_to_string(img)
        return 'st'