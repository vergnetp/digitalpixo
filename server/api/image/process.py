from typing import Union
from fastapi.responses import FileResponse
from pydantic import BaseModel
import uuid
import datetime as dt
import time, threading, os, multiprocessing
from concurrent.futures import ThreadPoolExecutor
import cv2
import numpy as np
import lib.image.process as im
import lib.image.ocr as ocr
import lib.translate.text as trans
from lib.log import log, logError

from fastapi import APIRouter
from fastapi.websockets import WebSocket

router = APIRouter()

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3' 

@router.websocket("/image/ws")
async def websocket(websocket: WebSocket):
    await websocket.accept()    
    await websocket.send_json({"msg": "Hello image"})
    while True:
        data = await websocket.receive_text()
        await websocket.send_text(f"Message text was: {data}")

@router.get("/image/grayscale",tags=["image"])
def grayscale(image64: str=''):      
    img = im.read('trunk/server/api/image/Olga.jpg')   
    if image64!='':
        img = im.string_to_cv(image64) 
    res_img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    st = im.cv_to_string(res_img)
    return st

_nb = 9
@router.post("/image/get_translation",tags=["image"])
def get_translation(image_id: str, return_file: bool=False):
    def _delete(img_name):
        os.remove(img_name)
    img_name = 'trunk/server/api/image/{0}.jpg'.format(image_id)
    thread = threading.Thread(target=_delete, args=[img_name])
    if os.path.exists(img_name):
        if return_file:
            thread.start()
            return FileResponse(img_name)
        else:
            global _nb
            img=im.read(img_name)
            thread.start()
            st = im.cv_to_string(img)
            return st
    else:
        return False

class Image(BaseModel):
    image64: str
    source_language:str='en'
    target_language:str='en'
    translation_model:str='google'
    accuracy_threshold: float=0.72

def _split(img, nb):
    height = img.shape[0]
    half = height // nb
    res = []
    for i in range(nb):
        res.append(img[(i)*half:(i+1)*half,:])
    return res

def _merge(img_id, nb):
    img_name = 'trunk/server/api/image/{0}'.format(img_id)
    img_name += '_{0}.jpg'
    img = im.read(img_name.format(1))
    for i in range(nb-1):        
        img = np.concatenate((img, im.read(img_name.format(i+2))), axis=0)
    return img
lock =threading.Lock()
@router.post("/image/translate",tags=["image"])
def translate(image:Image): 
    start_time = dt.datetime.now()   
    img = im.string_to_cv(image.image64)
    #pimg=im.cv_to_pil(img)
    #pimg.show
    o_img =img#cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    #pimg=im.cv_to_pil(o_img)
    #pimg.show()
    image_id = str(uuid.uuid4())
    imgs = []
    models = ocr.MODELS
    segments = models.get_text(img, models.KERASOCR, image.source_language, debug=False)
    i=0
    
    index = []
    print('The model found {0} segments'.format(len(segments)))
    print(segments[:]) 

    #make lines
    cache=[]
    while i < (len(segments)):
        print('Loop {0}'.format(str(i)))      
        box = segments[i][1]
        if i+1<len(segments):
            next_box = segments[i+1][1]
            x0, y0 = box[0]
            x1, y1 = box[1] 
            x2, y2 = box[2]
            x3, y3 = box[3] 
            middle=(y0+y1)/2
            right=x2
            nx0, ny0 = next_box[0]
            nx1, ny1 = next_box[1] 
            nx2, ny2 = next_box[2]
            nx3, ny3 = next_box[3] 
            left=x0
            print('index: {0} middle: {1} next high: {2} next low: {3}'.format(i, middle, ny0, ny1))
            if middle >ny0 and middle<ny1:# and abs(left-right)<40:
                print('YESS')
                cache.append([None,[(min(x0,nx0),min(y0,ny0)),(min(x1,nx1),max(y1,ny1)),(max(x2,nx2),max(y2,ny2)),(max(x3,nx3),min(y3,ny3))]])
                print(str(len(cache)))
                print(str(cache[-1]))
                print('will skip')
                i+=2
            else:
                print('NOOOO')                
                cache.append([None,box])
                print(str(len(cache)))
                print(str(cache[-1]))
                i+=1
        else:
            print('LASTTTT')
            cache.append([None,box])
            print(str(len(cache)))
            print(str(cache[-1]))
            i+=1
    segments=cache[:]

    print('There are {0} lines:\n'.format(len(cache)))
    
    #print(str(segments))   
    i=0
    for segment in segments:  
        i+=1      
        box = segment[1]
        cropped_img= im.crop_image(img, box, margin=0) 
        imgs.append({'index':i,'img':cropped_img,'source':image.source_language, 'target':image.target_language, 'accuracy':image.accuracy_threshold})
    #imgs = _split(img, _nb)
    useMulti = _nb > 1
    if useMulti:        
        pool=multiprocessing.pool.ThreadPool(_nb)#multiprocessing.Pool(nb)
        res = pool.map(_translate, imgs)
        #for i in range(nb):
            #thread = threading.Thread(target=_translate, args=[image_id, i + 1,ocr.MODELS, imgs[i], image.source_language, image.target_language, image.translation_model, image.accuracy_threshold])
            #procs.append(thread)
            #thread.start()
        #for proc in procs:
            #proc.get()#proc.join()
    else:
         _translate(image_id, 1,ocr.MODELS, imgs[0], image.source_language, image.target_language, image.translation_model, image.accuracy_threshold)
    
    pimg=im.cv_to_pil(img)
    
    pimg.save('trunk/server/api/image/pil.jpg')
    print(str(res))
    print('Multithreading returned {0} segments'.format(str(len(res))))
    i=0
    for segment in segments:        
        box = segment[1]
        try:            
            translated_text = res[i] 
            if translated_text is not None:
                color=None  
                try:           
                    cropped_img= im.crop_image(o_img, box, margin=1)
                    #pimg=im.cv_to_pil(cropped_img)
                    #pimg.show()
                    color = im.get_text_color(cropped_img)
                except Exception as e:
                    print(str(e))
                img = im.remove_text_from_box(img, box, margin=0)              
                img = im.add_text_in_box(img, translated_text, box, color)
        except Exception as e:
            print('Error for i={0} {1}'.format(i, str(e))) 
        i+=1
    img_name = 'trunk/server/api/image/{0}.jpg'.format(image_id)
    im.save_image(img, img_name) 
    time_elapsed = dt.datetime.now() - start_time
    log('TOTAL: {0}'.format(time_elapsed))
    return {'image_id': image_id}

def _translate(o):
    
    try:
        index=o['index']
        
        img = o['img']
        log('Threading - {0}'.format(index))
        source_language=o['source']
        target_language=o['target']
        accuracy_threshold=o['accuracy']
        translation_model='google'
        cache = []
        
        ocr_time = 0
        trans_time = 0
        img_time = 0
        start_time = dt.datetime.now()   
        start = time.time()
        
        #segments = models.get_text(img, models.KERASOCR, source_language, debug=False)
        segment_time = (time.time() - start)
        cropped_img= img
        img_time += (time.time() - start)   
        start = time.time()       
        lock.acquire()  
        try:  
            original_text = ocr.MODELS.get_best_first_segment_text(cropped_img, accuracy_threshold)
        except Exception as e:
            print('error in get best text: {0} {1}'.format(str(index), str(e)))
        lock.release()
        ocr_time += (time.time() - start) 
        print('index: {0}\nChinese text: {1}'.format(index, original_text))          
        if original_text is not None:           
            try:
                translated_text = trans.translate_text(original_text, target_language=target_language, model=translation_model)
                print('ok')
                return translated_text
            except Exception as e:
                print('Error translating: {0}'.format(str(e)))
                return None           
        else:
            return None      
    except Exception as e:
        print(index)
        print(e)
        pass       

@router.get("/image/translate_draft",tags=["image"])
def translate_draft(image64: str='', source_language: str='en',target_language: str='en', translation_model: str='google', accuracy_threshold: float=0.72, return_file: bool=True):
    def hash(box):
        x0, y0 = box[0]
        x1, y1 = box[1] 
        x2, y2 = box[2]
        x3, y3 = box[3]
        return "{0}|{1}|{2}|{3}|{4}|{5}|{6}|{7}".format(x0,y0,x1,y1,x2,y2,x3,y3)
    ocr_time = 0
    trans_time = 0
    img_time = 0
    start_time = dt.datetime.now()
    if image64=='':        
        img=im.read('trunk/server/api/image/test.jpg') 
    else:
        img = im.string_to_cv(image64)
    start = time.time()
    log('Tensorflow should be initialized. Will now start the heavy work with KERASOCR')
    segments = ocr.MODELS.get_text(img, ocr.MODELS.KERASOCR, source_language, debug=False)
    segment_time = (time.time() - start)    
    threads = []    
    def process_segment(box, img):
        global cache
        cropped_img= im.crop_image(img, box, margin=3)                 
        original_text = ocr.MODELS.get_best_first_segment_text(cropped_img, accuracy_threshold)           
        if original_text is not None:
            translated_text = trans.translate_text(original_text, target_language=target_language, model=translation_model)
            cache[hash(box)] = translated_text
    for segment in segments:
        box = segment[1]               
        t = threading.Thread(target=process_segment, args=[box, img])
        threads.append(t)
        t.start()
        #process_segment(box, img, img_time, ocr_time,trans_time)
    for t in threads:
        t.join()
    print('multi complete')
    for segment in segments:
        print('segment')
        box = segment[1]
        print('box')
        img = im.remove_text_from_box(img, box, margin=3) 
        translated_text = cache.get(hash(box), None) 
        if translated_text is not None:
            img = im.add_text_in_box(img, translated_text, box)        
    img_name = 'trunk/server/api/image/{0}.jpg'.format(uuid.uuid4())
    im.save_image(img, img_name)    
    time_elapsed = dt.datetime.now() - start_time
    log('Total run time: {0}'.format(time_elapsed))
    log('Segment run time: {0}'.format(segment_time))
    log('OCR run time: {0}'.format(ocr_time))
    log('Image processing time: {0}'.format(img_time))
    log('Translation run time: {0}'.format(trans_time))
    if return_file:
        return FileResponse(img_name)
    else:
        st = im.cv_to_string(img)
        return st

