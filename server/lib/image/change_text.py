import cv2
from lib.image import ocr,process

def change_text(img_path, lang='ch', tanslate=False):
    img=cv2.imread(img_path)  
    segments = ocr.get_text(img,ocr.MOD.KERASOCR,lang)