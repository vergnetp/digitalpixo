from typing import Union
from fastapi.responses import FileResponse
from fastapi import Request, HTTPException
from fastapi import  UploadFile, File
from pydantic import BaseModel
import uuid, shutil
import json
import datetime as dt
import time, threading, os, multiprocessing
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
    img_name = 'trunk/server/api/image/{0}.png'.format(image_id)
    thread = threading.Thread(target=_delete, args=[img_name])
    if os.path.exists(img_name):
        if return_file:
            thread.start()
            return FileResponse(img_name)
        else:
            global _nb
            img=im.read(img_name)
            #im.cv_to_pil(img).show()
            thread.start()
            st = im.cv_to_string(img)
            return st
    else:
        return False

class ImageTranslate(BaseModel):
    api_key: str    
    image: str=None
    #uploaded_file: UploadFile = File(...)
    image_name: str='unknown'
    source_language:str='English'
    target_language:str='English'
    translation_model:str='google'
    accuracy_threshold: float=0.72
    delete_only: bool=False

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

def _inline(lines, segment):
    if len(lines) ==0:
        lines.append([segment])
        return
    box1 = lines[-1][-1][1]
    box2 = segment[1]
    leftmost=box1
    rightmost=box2
    if box1[0][0]>box2[0][0]:
        leftmost=box2
        rightmost=box1
    x0, y0 = leftmost[0]
    x1, y1 = leftmost[1] 
    x2, y2 = leftmost[2]
    x3, y3 = leftmost[3] 
    middle=(y0+y1)/2
    right=x2
    nx0, ny0 = rightmost[0]
    nx1, ny1 = rightmost[1] 
    nx2, ny2 = rightmost[2] 
    nx3, ny3 = rightmost[3] 
    left=nx0
    nmiddle = (ny0+ny1)/2
    test = middle >ny0 and middle<ny1 and nmiddle >y0 and nmiddle<y1 #and (abs(left-right)<30)
    #debug('middle: {0} top: {1} bottom {2} right {3} left: {4} test: {5}'.format(int(middle), int(ny0),int(ny1),int(right),int(left),test))
    if test:            
        #lines.pop()
        #new_segment = [None,[(min(x0,nx0),min(y0,ny0)),(min(x1,nx1),max(y1,ny1)),(max(x2,nx2),max(y2,ny2)),(max(x3,nx3),min(y3,ny3))]]
        
        lines[-1].append(segment)
    else:
        lines.append([segment])

class Test(BaseModel):
    api_key:str=None
    uploaded_file: UploadFile = File(...)

@router.post('/upload')
def upload_file(data:Test):
    uuid = str(uuid.uuid4())
    ext = data.uploaded_file.filename.split('.')[1]
    path = 'trunk/server/resources/files/temp/{0}.{1}'.format(uuid, ext)    
    with open(path, 'w+b') as file:
        shutil.copyfileobj(data.uploaded_file.file, file)
    return {
        'api_key': data.api_key,
        'uuid': uuid,
        'path': path
    }

@router.post("/image/translate",tags=["image"])
def translate(image:ImageTranslate):
    def exit(pimg,image_id, img_name, times):
        print(pimg)
        im.save_pil(pimg, img_name)
        time_elapsed = time.time() - start_time
        tot = 0
        for key in times.keys():
            tot += times[key]
            debug('{0}: {1} ms'.format(key, int(times[key] * 1000)))
        debug('Unexplain: {0} ms'.format(int((time_elapsed - tot) * 1000)))
        log('TOTAL: {0} ms'.format(int(time_elapsed * 1000)))
        return {'image_id': image_id}
    
    try:
        start_time = time.time()
        if image.api_key != 'me':
            remaining_uses = app.logic.api_key.use_key(image.api_key)
        delete_only=image.delete_only
        image_name=image.image_name
        image_length=len(image.image)
        segments_file='trunk/server/api/image/segments_{0}_{1}.json'.format(image_name,image_length) # tiny risk of name collision
        image_id = str(uuid.uuid4()) 
        img_name = 'trunk/server/api/image/{0}.png'.format(image_id) 
        times = {}
        img = im.string_to_cv(image.image)        
        o_img = im.string_to_cv(image.image)
        po_img = im.cv_to_pil(img) 
        
        # INIT
        start = time.time()
        models = ocr.MODELS
        times['Models initialization'] = time.time() - start
        
        # SEGMENTATION
        start = time.time()
        if os.path.exists(segments_file) and False:
            with open(segments_file,'r') as f:
                txt = f.read()
                segments = json.loads(txt)
        else:
            model = models.GOOGLEOCR
            segments = models.get_text(img, model, image.source_language, debug=False)
            if model == models.GOOGLEOCR:
                segments=segments[1::]
            with open(segments_file,'w') as f:                
                f.write(json.dumps(segments)) 
        times['Segmentation'] = time.time() - start  
        
        debug('The model found {0} segments'.format(len(segments)))

        if False:
            for segment in segments:
                box = segment[1]
                print(segment)
                im.add_rectangle_to_box(img, box)
            return exit(im.cv_to_pil(img),image_id,img_name,times)
                                          
        
        # LINES
        start = time.time()
        lines=[]    
        segments=sorted(segments, key=lambda segment: (segment[1][0][1])+(segment[1][1][1])/2)
        for segment in segments:        
            _inline(lines, segment)
        cache=[]
        for line in lines:
            cache.append(sorted(line, key=lambda segment:segment[1][0][0]))
        
        lines=[]
        for line in cache:        
            lines.append(line[0])   
            for i in range(len(line)-1):
                leftseg = lines[-1]
                rightseg = line[i+1]
                leftmost=leftseg[1]
                rightmost=rightseg[1]
                if abs(rightmost[0][0]-leftmost[2][0])<30:
                    x0, y0 = leftmost[0]
                    x1, y1 = leftmost[1] 
                    x2, y2 = leftmost[2]
                    x3, y3 = leftmost[3]                
                    nx0, ny0 = rightmost[0]
                    nx1, ny1 = rightmost[1] 
                    nx2, ny2 = rightmost[2] 
                    nx3, ny3 = rightmost[3] 
                    new_segment = [lines[-1][0]+' '+line[i+1][0],[(min(x0,nx0),min(y0,ny0)),(min(x1,nx1),max(y1,ny1)),(max(x2,nx2),max(y2,ny2)),(max(x3,nx3),min(y3,ny3))]]
                    lines.pop()
                    lines.append(new_segment)
                else:
                    lines.pop()
                    lines.append(leftseg)
                    lines.append(rightseg)
        times['Finding lines'] = time.time() - start
        debug('There are {0} lines'.format(len(lines)))
    
        if False:
            for segment in lines:
                box = segment[1]
                print(segment)
                im.add_rectangle_to_box(img, box)
            return exit(im.cv_to_pil(img),image_id,img_name,times)
    
        # REMOVING TEXT
        start = time.time()        
        i=0
        for segment in lines:          
            box = segment[1]
            #im.add_rectangle_to_box(img,box)
            try:
                dim = int((box[1][1]-box[0][1])*(box[2][0]-box[0][0]))
                if dim<20000:
                    margin=-2
                elif dim <40000:
                    margin =-1
                elif dim<80000:
                    margin =0
                elif dim <120000:
                    margin=1
                margin=1
                print('Dim {0} Margin: {1}'.format(dim, margin))
                #img = im.remove_text_from_box(img, box, margin=-margin) 
            except Exception as e:
                print('Error for i={0} {1}'.format(i, str(e))) 
            i+=1
        times['Removing text'] = time.time() - start

        
          

        # PREPPING
        start = time.time()    
        imgs = [] 
        i=0
        lock = threading.Lock()
        for segment in lines:  
            i+=1      
            box = segment[1]            
            cropped_img= im.crop_image(o_img, box, margin=-2) 
            imgs.append({'lock':lock,'index':i,'img':cropped_img,'source':image.source_language, 'target':image.target_language,'translation_model':image.translation_model, 'accuracy':image.accuracy_threshold})
        times['Cropping the lines'] = time.time() - start    
        #return exit(im.cv_to_pil(img),image_id,img_name,times)
        # RECO
        start = time.time()
        useMulti = True
        if useMulti:        
            wait_time=200 #google service and locks
            compute_time=1000 #ocr time
            nb_threads = int(os.cpu_count()*(1+wait_time/compute_time))
            debug('{0} threads created'.format(nb_threads))
            pool=multiprocessing.pool.ThreadPool(nb_threads)#multiprocessing.Pool(nb)
            res = pool.map(_translate, imgs)
            #for i in range(nb):
                #thread = threading.Thread(target=_translate, args=[image_id, i + 1,ocr.MODELS, imgs[i], image.source_language, image.target_language, image.translation_model, image.accuracy_threshold])
                #procs.append(thread)
                #thread.start()
            #for proc in procs:
                #proc.get()#proc.join()
        else:
            res=[]
            #for one_img in imgs:
            #    res.append(_translate(one_img))
            for segment in segments:
                res.append(trans.translate_text(segment[0], target_language=image.target_language, model=image.translation_model))
        debug(str(res))
        times['Recognizing and translating text in lines'] = time.time() - start


        # REMOVING TEXT
        i=0
        for segment in lines:
            box = segment[1]
            if i<len(lines)-1:
                box2= lines[i+1][1]
                margin=-min(6,max(0,int((box2[0][1]-box[1][1])/2)-1))
            else:
                margin=-1               
            print('Margin: {0}'.format(margin))
            translated_text = res[i] 
            i+=1
            if translated_text is not None:
                #im.add_rectangle_to_box(img,box,(0,255,0),0)
                img = im.remove_text_from_box(img, box, margin_x=-4, margin_y=margin)
        if delete_only:
            #im.show(img)
            return exit(im.cv_to_pil(img), image_id, img_name, times) 
        
        # ADDING TEXT
        start = time.time()
        i=0
        po_img=im.cv_to_pil(img)
        for segment in lines:
            box = segment[1]
            try:            
                translated_text = res[i] 
                if translated_text is not None:
                    color=None  
                    try:           
                        cropped_img= im.crop_image(o_img, box, margin=0)
                        #pimg=im.cv_to_pil(cropped_img)
                        #pimg.show()
                        color = im.get_text_color(cropped_img)
                    except Exception as e:
                        print('Error in get_text_colour: '+str(e))
                        color = im.get_text_color(cropped_img, True)  
                                               
                    po_img = im.add_text_in_box(po_img, translated_text, box, color)
                    #im.add_rectangle_to_box(img, box)
            except Exception as e:
                print('Error for i={0} {1}'.format(i, str(e))) 
            i+=1
        times['Adding text'] = time.time() - start

        # SAVING
        return exit(po_img, image_id, img_name, times)
    except NoCreditError as err: 
        raise HTTPException(status_code=500, detail=err.description)
    except Exception as e:
        print(e)
        raise HTTPException(status_code=500, detail="An internal error occured. Please try again later.")
    
def _translate(o):    
    try:
        index=o['index']
        lock=o['lock']
        img = o['img']
        #log('Threading - {0}'.format(index))
        source_language=o['source']
        target_language=o['target']
        accuracy_threshold=o['accuracy']
        translation_model=o['translation_model']
               
        ocr_time = 0
        trans_time = 0
        lock_time=0

        total_start=time.time()            
        lock.acquire()  
        lock_time+=time.time()-total_start
        try:  
            start = time.time() 
            original_text = ocr.MODELS.get_best_first_segment_text(img, accuracy_threshold, source_language)            
            ocr_time += (time.time() - start) 
        except Exception as e:
            print('error in get best text: {0} {1}'.format(str(index), str(e)))
            ocr_time += (time.time() - start) 
        start=time.time()
        lock.release()
        lock_time+=time.time()-start
       
        print(original_text)
        start = time.time()  
        if original_text is not None and original_text !='':           
            try:
                translated_text = trans.translate_text(original_text, target_language=target_language, model=translation_model)
                trans_time += (time.time() - start) 
                debug('Thread {4} | {5} | ocr time: {0} translation time: {1} lock:{2} total:{3}'.format(int(ocr_time*1000), int(trans_time*1000),int(lock_time*1000), int((time.time()-total_start)*1000), index, original_text))
                return translated_text
            except Exception as e:
                print('Error translating: {0}'.format(str(e)))
                return None           
        else:
            debug('NOK - Thread {4} | {5} | ocr time: {0} translation time: {1} lock:{2} total:{3}'.format(int(ocr_time*1000), int(trans_time*1000),int(lock_time*1000), int((time.time()-total_start)*1000), index, original_text))
            #im.cv_to_pil(img).show()
            return None      
    except Exception as e:
        print(index)
        print(e)
        pass       
