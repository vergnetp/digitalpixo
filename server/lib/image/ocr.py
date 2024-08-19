import os, json
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import tensorflow as tf
tf.get_logger().setLevel('ERROR')
import keras_ocr 
import pytesseract
from google.cloud import vision
import cv2
from paddleocr import PaddleOCR
import lib.utils as utils
import lib.secrets as secrets
import lib.log as logger

 
class MODELS():
    """
    KERASOCR only supports English but is very good at identifying text blocks, even in Chinese charatcters (useful to erase those)
    
    PYTESSERACT is a wraper for a command line tool (tesseract) that need to be installed separately and pointed to. Supports many languages.
    
    PADDLEOCR support many languages and is supposed to be very good with Chinese (but less so in mixed mode)
    
    GOOGLEOCR is not implemented yet. It will call Google Vision. 
    """    
    KERASOCR = 'kerasocr'
    PYTESSERACT = 'pytesseract'
    PADDLEOCR = 'paddleocr'
    GOOGLEOCR = 'googleocr'

    __cache={KERASOCR:None,PYTESSERACT:None,PADDLEOCR:None,GOOGLEOCR:None}

    @staticmethod
    def init_kerasocr():        
        if MODELS.__cache[MODELS.KERASOCR] is None:
            print('Need to init ocr models (kerasocr)')
            os.environ[MODELS.KERASOCR] = "tensorflow"            
            pipeline = keras_ocr.pipeline.Pipeline()            
            MODELS.__cache[MODELS.KERASOCR]=pipeline
        return MODELS.__cache[MODELS.KERASOCR]

    @staticmethod
    def init_pytesseract():
        if MODELS.__cache[MODELS.PYTESSERACT] is None: 
            tesseract_exe = '/usr/bin/tesseract'
            if not os.path.exists(tesseract_exe):
                tesseract_path = utils.build_path(utils.get_repo(), 'server', 'resources', 'libs', 'Tesseract-OCR')  
                tesseract_exe = utils.build_path(tesseract_path, 'tesseract')           
                os.environ["PATH"] += os.pathsep + tesseract_path    
            pytesseract.pytesseract.tesseract_cmd = tesseract_exe
            MODELS.__cache[MODELS.PYTESSERACT]=pytesseract
        return MODELS.__cache[MODELS.PYTESSERACT]

    @staticmethod
    def init_paddleocr(lang='en'):
        #if MODELS.__cache[MODELS.PADDLEOCR] is None:            
        MODELS.__cache[MODELS.PADDLEOCR]=PaddleOCR(use_angle_cls=True, lang=lang,show_log = False) # this is quick, and like that no need to re-init with change in lang
        return MODELS.__cache[MODELS.PADDLEOCR]

    @staticmethod
    def get_text(img, model=PADDLEOCR,lang='English',debug=False):
        '''
        return a list of prediction for each segment in the picture:
        [['predicted text',coord,conf]] 
        where conf is a double e.g. 0.999, the confidence estiame of the text prediction 
        and coord is an array of 4 points (topleft,bottomleft,bottomright,topright)
        e.g. [[452.38, 61.95], [579.79, 61.95], [579.79, 93.51], [452.38, 93.51]]
        '''
        details = utils.get_language_details(lang) #{"language":"English","paddleocr":"en","tesseract":"eng","google":"en","deepl":"EN-US"}#utils.get_language_details(lang) 
        if model==MODELS.PADDLEOCR:
            try:
                #import lib.image.process as process
                #process.show(img)
                abr = details.get('paddleocr', None)
                if abr is None:
                    return None
                mod=MODELS.init_paddleocr(abr)
                res = mod.ocr(img, cls=True)
                if debug:
                    print(MODELS.PADDLEOCR)
                    print(res)
                cache=[]
                if res is not None and res[0] is not None:
                    for i in range(len(res[0])):
                        coord=[res[0][i][0][0],res[0][i][0][3],res[0][i][0][2],res[0][i][0][1]]
                        text=res[0][i][1][0]
                        conf=res[0][i][1][1]
                        cache.append([text,coord,conf])
                return cache
            except Exception as e:
                print('Error in paddleocr: {0}'.format(str(e)))     
        if model==MODELS.KERASOCR:
            mod=MODELS.init_kerasocr()
            res=mod.recognize([img])
            if debug:
                print(MODELS.KERASOCR)
                print(res)        
            cache=[]
            if res is not None and res[0] is not None:
                for segment in res[0]:
                    text = segment[0]
                    coord = segment[1]                     
                    cache.append([text,[coord[0].tolist(),coord[3].tolist(),coord[2].tolist(),coord[1].tolist()],0.5])
            return cache#confidence missing
        if model==MODELS.PYTESSERACT:
            try:
                abr = details.get('tesseract', None)
                if abr is None:
                    return None
                mod=MODELS.init_pytesseract()
                res=mod.image_to_data(img, lang=('eng+'+abr),output_type=mod.Output.DICT,config='--psm 6')
                if debug:
                    print(MODELS.PYTESSERACT)
                    print(res)
                cache=[]
                if res is not None and res['text'] is not None:
                    text = ''
                    coord=[[],[],[],[]]
                    conf=0
                    nbWords = 0
                    for i in range(len(res['text'])):
                        if res['conf'][i] > 0:
                            if nbWords == 0:
                                coord[0] = [res['left'][i],res['top'][i]]
                                coord[1] = [res['left'][i],res['top'][i]+res['height'][i]]
                            if i==len(res['text'])-1:
                                coord[2] = [res['left'][i]+res['width'][i],res['top'][i]+res['height'][i]]
                                coord[3] = [res['left'][i]+res['width'][i],res['top'][i]]
                            nbWords += 1
                            text += res['text'][i]
                            conf += res['conf'][i]
                    if nbWords>0:                
                        conf = (conf/nbWords)/100
                        cache.append([text,coord,conf])
                return cache  
            except Exception as e:
                print('Error in tesseract: {0}'.format(str(e)))
                print(str(img)) 
        if model==MODELS.GOOGLEOCR:            
            os.environ['GOOGLE_APPLICATION_CREDENTIALS'] = secrets.get_google_credentials_path()            
            client = vision.ImageAnnotatorClient()
            is_success, im_buf_arr = cv2.imencode(".jpg", img)
            content = im_buf_arr.tobytes()
            image = vision.Image(content=content)
            response = client.text_detection(image=image)
            texts = response.text_annotations   
            [['predicted text',coord,conf]] 
            cache = []         
            for text in texts:
                text = text.description
                conf = 0.9
                coord=[[],[],[],[]]
                verts = text.bounding_poly.vertices
                coord = [[verts[0].x, verts[0].y], [verts[3].x, verts[3].y], [verts[2].x, verts[2].y], [verts[1].x, verts[1].y]]
                cache.append([text,coord,conf,text.locale])
            return cache
        return []

    @staticmethod
    def get_first_segment(r):
        if (len(r)>0): 
            text=r[0][0]
            conf=r[0][2]
            return (text,conf)
        else:
            return ('',0)

    @staticmethod   
    def get_best_first_segment_text(img, threshold=0.72, lang='English'):
        """AI is creating summary for get_best_first_segment_text

        Args:
            img ([type]): [description]
            threshold (float, optional): [description]. Defaults to 0.72.

        Returns:
            [str]: the text or None
        """    
        models = [MODELS.PYTESSERACT,MODELS.PADDLEOCR]    
        best = None
        best_conf = 0
        for model in models:
            text, conf = MODELS.get_first_segment(MODELS.get_text(img, model, lang=lang))            
            if conf > best_conf:
                best = text
                best_conf = conf
        if best_conf > threshold:
            return best
        else:
            return None

#logger.debug('***** INIT OCR MODELS - START *****')
#MODELS.init_pytesseract()
#MODELS.init_kerasocr()
#MODELS.init_paddleocr()
#logger.debug('***** INIT OCR MODELS - END *****')