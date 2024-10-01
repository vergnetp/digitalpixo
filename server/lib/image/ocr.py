import os, json
import hashlib
from google.cloud import vision
import cv2

import lib.utils as utils
import lib.secrets as secrets
import lib.log as logger
from lib.errors import TrackError
 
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
            import keras_ocr 
            print('Need to init ocr models (kerasocr)')
            os.environ[MODELS.KERASOCR] = "tensorflow"            
            pipeline = keras_ocr.pipeline.Pipeline()            
            MODELS.__cache[MODELS.KERASOCR]=pipeline
        return MODELS.__cache[MODELS.KERASOCR]

    @staticmethod
    def init_pytesseract():
        if MODELS.__cache[MODELS.PYTESSERACT] is None: 
            import pytesseract
            tesseract_exe = '/usr/bin/tesseract'
            if not os.path.exists(tesseract_exe):
                tesseract_path = utils.build_path(utils.get_root(), 'server', 'resources', 'libs', 'Tesseract-OCR')  
                tesseract_exe = utils.build_path(tesseract_path, 'tesseract')           
                os.environ["PATH"] += os.pathsep + tesseract_path    
            pytesseract.pytesseract.tesseract_cmd = tesseract_exe
            MODELS.__cache[MODELS.PYTESSERACT]=pytesseract
        return MODELS.__cache[MODELS.PYTESSERACT]

    @staticmethod
    def init_paddleocr(lang='en'):        
        #if MODELS.__cache[MODELS.PADDLEOCR] is None:  
        from paddleocr import PaddleOCR          
        MODELS.__cache[MODELS.PADDLEOCR]=PaddleOCR(use_angle_cls=True, lang=lang,show_log = False) # this is quick, and like that no need to re-init with change in lang
        return MODELS.__cache[MODELS.PADDLEOCR]

    @staticmethod
    def get_text(img, model=PADDLEOCR,lang='English',debug=False):
        '''
        Return a list of prediction for each segment in the picture: [[predicted_text,coord,conf,locale]], where
        * predicted_text is the text that the model recognized. 
        * coord is an array of 4 points (topleft,bottomleft,bottomright,topright).
        * conf is a double e.g. 0.999, the confidence estimate of the text prediction.
        * locale is the language identified by the model (e.g. 'en'). This only works with google model.

        Note:
            With MODESL.GOOGLEOCR the lang is ignored (auto-detection)

        Args:
            img (numpy.ndarray): An openCV image.
            model (str, optional) One of MODELS.GOOGLEOCR, MODELS.PADDLEOCR, MODELS.KERASOCR, MODELS.PYTESSERACT. Defaults to MODELS.GOOGLEOCR.
            lang (str, optional): The most likely language of the texts in the pictures. Defaults to 'English'.
            debug (bool, optional): Wether to print debug info. Defaults to False.
        '''  
        try:      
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
                            cache.append([text,coord,conf,''])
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
                        cache.append([text,[coord[0].tolist(),coord[3].tolist(),coord[2].tolist(),coord[1].tolist()],0.9,''])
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
                            cache.append([text,coord,conf,''])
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
                segments = response.text_annotations 
                if len(segments)==0:
                    return []
                lang = segments[0].locale                 
                cache = []         
                for segment in segments:
                    text = segment.description
                    conf = 0.9                
                    verts = segment.bounding_poly.vertices
                    locale = lang
                    if segment.locale not in (None, ''):
                        locale = segment.locale
                    coord = [[verts[0].x, verts[0].y], [verts[3].x, verts[3].y], [verts[2].x, verts[2].y], [verts[1].x, verts[1].y]]
                    cache.append([text, coord, conf, locale])
                return cache
            return []
        except Exception as e:
            raise TrackError(e)
        
    def get_segments(img, model=PADDLEOCR, lang='English', debug=False):
        """          
        Return a list of prediction for each segment in the picture: [[predicted_text,coord,conf,locale]], where
        * predicted_text is the text that the model recognized. 
        * coord is an array of 4 points (topleft,bottomleft,bottomright,topright).
        * conf is a double e.g. 0.999, the confidence estimate of the text prediction.
        * locale is the language identified by the model (e.g. 'en'). This only works with google model.

        Notes:
            * To speed up multi-uses, the segments are saved and retrieved from a local cache based on a hash of the image.          
            * With MODESL.GOOGLEOCR the lang is ignored (auto-detection)

        Args:
            img (numpy.ndarray): An openCV image.
            model (str, optional) One of MODELS.GOOGLEOCR, MODELS.PADDLEOCR, MODELS.KERASOCR, MODELS.PYTESSERACT. Defaults to MODELS.GOOGLEOCR.
            lang (str, optional): The most likely language of the texts in the pictures. Defaults to 'English'.
            debug (bool, optional): Wether to print debug info. Defaults to False.
        """    
        try:            
            hash_func = hashlib.new('sha256')
            image_data = cv2.imencode('.png', img)[1].tobytes()
            hash_func.update(image_data)
            hash_value = hash_func.hexdigest()
            segments_folder = utils.build_path(utils.get_resources_folder(), 'files', 'segments')
            if not os.path.exists(segments_folder):
                os.mkdir(segments_folder)
            segments_file = utils.build_path(segments_folder, f'{hash_value}.json' )       
            if os.path.exists(segments_file):
                with open(segments_file, 'r') as f:
                    segments = json.loads(f.read())
            else:           
                segments = MODELS.get_text(img, model, lang, debug)           
                with open(segments_file, 'w') as f:
                    f.write(json.dumps(segments))
            return segments
        except Exception as e:
            raise TrackError(e)
        
    @staticmethod
    def get_first_segment(r):
        try:
            if (len(r)>0): 
                text=r[0][0]
                conf=r[0][2]
                return (text,conf)
            else:
                return ('',0)
        except Exception as e:
            raise TrackError(e)
        
    @staticmethod   
    def get_best_first_segment_text(img, models = [GOOGLEOCR], threshold=0.72, lang='English'):
        """
        Use the models to return the first segment found in img, and return the prediction that has the highest confidence.

        Note:
            if no confidence is higher than the threshold, the function returns None

        Args:
            img (numpy.ndarray): An openCV image.
            model (List, optional) A lits of some of MODELS.GOOGLEOCR, MODELS.PADDLEOCR, MODELS.KERASOCR, MODELS.PYTESSERACT. Defaults to [MODELS.GOOGLEOCR].            
            threshold (float, optional): The minimum confidence required to acknoledge some text was recognized. Defaults to 0.72.
            lang (str, optional): The most likely language of the texts in the pictures. Defaults to 'English'.

        Returns:
            List: None or a segment: [predicted_text,coord,conf,locale]
        """ 
        try:       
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
        except Exception as e:
            raise TrackError(e)
        
#logger.debug('***** INIT OCR MODELS - START *****')
#MODELS.init_pytesseract()
#MODELS.init_kerasocr()
#MODELS.init_paddleocr()
#logger.debug('***** INIT OCR MODELS - END *****')