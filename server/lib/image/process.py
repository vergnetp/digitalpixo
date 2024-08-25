import cv2
import base64, re, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import lib.utils as utils
import lib.log as logger


def get_text_color(img, debug=False):
    o_img=cv_to_pil(img).convert('RGB')
    
    g_img = o_img.convert("L")  
   
    THRESHOLD_VALUE = 100
    pimg=g_img.point(lambda x: 255 if x > THRESHOLD_VALUE else 0, mode='1')
   
    if len(pimg.getcolors()) == 1:
        THRESHOLD_VALUE = 200
        pimg=g_img.point(lambda x: 255 if x > THRESHOLD_VALUE else 0, mode='1')
       
    dominance =get_background_color(pimg)
    
    if type(dominance)==type((1,2,3)):          
        is_light = sum(dominance) > 128*3      
    else:
        is_light = dominance > 128    
    if debug:
        print('is_light: {0}'.format(str(is_light)))
    target_color = 255
    if is_light:
        target_color = 0
    
    pixels = list(pimg.getdata())    
    cache=[]  
    for i in range(len(pixels)-2):
        #i = random.randint(0,len(pixels)-1)
        if pixels[i]==target_color and pixels[i+1]==target_color and pixels[i+2]==target_color:
            cache.append(i+1)
            if len(cache)>200:
                break    
    pixels = list(o_img.getdata())
    
    text_color=[0,0,0]
    for i in range(len(pixels)):
        if i not in cache:
            pixels[i]=(255,0,0)
        else:
            (r,g,b) = pixels[i]
            #print('real colors: ({0},{1},{2})'.format(r,g,b))      
            text_color[0]+=r
            text_color[1]+=g
            text_color[2]+=b
    text_color[0]=int(text_color[0]/len(cache))
    text_color[1]=int(text_color[1]/len(cache))
    text_color[2]=int(text_color[2]/len(cache))
    text_color=tuple(text_color)
    (r,g,b)=text_color  
    
    #imNew=Image.new(o_img.mode ,o_img.size)
    #imNew.putdata(pixels)    
    #imNew.show()
       
    if abs(sum(text_color)-sum(dominance))<300:
        print('not good')
        #text_color=(255,255,255)
        #if is_light:
            #text_color=(0,0,0)
        #print(str(text_color))
        #pimg.show()
    return text_color

def read(img_path):
    img = cv2.imread(img_path)
    return img

def show(img):
    pimg=cv_to_pil(img)
    pimg.show()

def cv_to_pil(img):
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    pimg=Image.fromarray(img_rgb)
    return pimg

def save_pil(pimg, name):
    pimg.save(name)
    
def pil_to_cv(pimg):
    img = np.array(pimg.convert('RGB'))[:, :, ::-1].copy()
    return img

def save_image(img, name):
    if len(img) == 0:
        print('{0} is empty!'.format(name))
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)    
    cv2.imwrite(name,img_rgb,[cv2.IMWRITE_JPEG_QUALITY, 100])

def cv_to_string(img):    
    st = base64.b64encode(cv2.imencode('.png', img)[1]).decode()
    st = 'data:image/png;base64,{0}'.format(st) + '=' * (-len(st) % 4)
    return st

def decode_base64(data, altchars=b'+/'):
    """Decode base64, padding being optional.

    :param data: Base64 data as an ASCII byte string
    :returns: The decoded byte string.

    """
    data = re.sub(rb'[^a-zA-Z0-9%s]+' % altchars, b'', data)  # normalize
    missing_padding = len(data) % 4
    if missing_padding:
        data += b'='* (4 - missing_padding)
    return base64.b64decode(data, altchars)

def fix_base64_padding(b64_string):
    """Fix padding for Base64 string."""
    b64_string=re.sub("/^data:image\/[a-zA-Z]+;base64,/", "",b64_string)
    b64_string=b64_string.replace('data:image/jpeg;base64,','') 
    b64_string=b64_string.replace('data:image/jpg;base64,','') 
    b64_string=b64_string.replace('data:image/png;base64,','')    
    res = b64_string + '=' * (-len(b64_string) % 4)
    return res

def string_to_cv(st):
    jpg_original = fix_base64_padding(str(st))    
    #logger.logError('final base64: ')
    #logger.logError(jpg_original)
    try:
        jpg_original = base64.b64decode(jpg_original)
    except base64.binascii.Error as e:
        print("Failed to decode Base64 string:", e)
        raise
    jpg_as_np = np.frombuffer(jpg_original, dtype=np.uint8)
    img = cv2.imdecode(jpg_as_np, flags=1)
    if img is None:
        raise ValueError("Failed to decode the image. The input data may be corrupted or not represent an image.")
    return img

def get_dominant_color(pil_img):
    img = pil_img.copy()
    img = img.convert("RGB")    
    dominant_color = sorted(list(img.getcolors(img.size[0]*img.size[1])))[-1][1]
    #img = img.resize((1, 1), resample=0)
    #dominant_color = img.getpixel((0, 0))
    return dominant_color

def get_background_color(pil_img):    
    img = pil_img.convert("RGB")
    (r1,g1,b1)=img.getpixel((0,0))    
    (r2,g2,b2)=img.getpixel((0,img.size[1]-1))    
    (r3,g3,b3)=img.getpixel((img.size[0]-1,img.size[1]-1))
    (r4,g4,b4)=img.getpixel((img.size[0]-1,0))
    return (int((r1+r2+r3+r4)/4), int((g1+g2+g3+g4)/4), int((b1+b2+b3+b4)/4))

def split(img, nb=2):
    """
    Split an image in nb horizontal parts.
    NB. Use the merge function to reverse.

    Args:
        img (array of pixels): An array of pixels
        nb (int): The number of parts. Defaults to 2

    Returns:
        List(array of pixels): A list of images
    """    
    height = img.shape[0]
    half = height // nb
    res = []
    for i in range(nb):
        res.append(img[(i)*half:(i+1)*half,:])
    return res

def merge(splits=[]):
    """
    Add horizontal parts of an image back together (probably created with the split function)

    Args:
        splits (list, optional): List of images. Defaults to [].

    Returns:
        array of pixels: An image (array of pixels)
    """    
    for split in splits:      
        img = np.concatenate(img, split, axis=0)
    return img

def load_font(name, size=1):
    path = utils.lib.utils.path.build_relative_path('fonts','ofl','lato','Lato-Regular.ttf')    
    font = ImageFont.truetype(path, size=size)    
    return font

def get_main_color(img, nbColors=256):
    colors = img.getcolors(nbColors) #put a higher value if there are many colors in your image
    max_occurence, most_present = 0, 0
    try:
        for c in colors:
            if c[0] > max_occurence:
                (max_occurence, most_present) = c
        return most_present
    except TypeError:
        raise Exception("Too many colors in the image")
    
def find_font(word, width, height): 
    file_name = utils.build_path(utils.get_repo(),'server','resources','files','fonts','DejaVuSans.ttf')   
    font = ImageFont.truetype(file_name, 1)   #ImageFont.load_default(1)
    for size in range(1, 150):
        font = ImageFont.truetype(file_name,size)        
        left, top, right, bottom = font.getbbox(word)  
        w = right - left
        h = bottom - top
        if w >= width-1 or h >= height-1:            
            break    
    return font

def pre_process(img):    
    img = cv2.resize(img, None, fx=1.2, fy=1.2, interpolation=cv2.INTER_CUBIC)
    img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    mask = np.zeros(img.shape, dtype=np.uint8)
    ret=cv2.bitwise_not(img, mask)    
    kernel = np.ones((1, 1), np.uint8)
    img = cv2.dilate(img, kernel, iterations=1)
    img = cv2.erode(img, kernel, iterations=1)
    cv2.threshold(cv2.GaussianBlur(img, (5, 5), 0), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    cv2.threshold(cv2.bilateralFilter(img, 5, 75, 75), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    cv2.threshold(cv2.medianBlur(img, 3), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    cv2.adaptiveThreshold(cv2.GaussianBlur(img, (5, 5), 0), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
    cv2.adaptiveThreshold(cv2.bilateralFilter(img, 9, 75, 75), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
    cv2.adaptiveThreshold(cv2.medianBlur(img, 3), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
    return img

def remove_text_from_box(img, box, margin_x=0, margin_y=0):
    x0, y0 = box[0]
    x1, y1 = box[1] 
    x2, y2 = box[2]
    x3, y3 = box[3] 
    mx=margin_x   
    #pts=np.array([[x0+m,y0+m],[x1+m,y1-m],[x2-m,y2-m],[x3-m,y3+m]],dtype="int32") 
    my =margin_y
    pts=np.array([[x0+mx,y0+my],[x1+mx,y1-my],[x2-mx,y2-my],[x3-mx,y3+my]],dtype="int32") 
    mask = np.zeros(img.shape[:2], dtype="uint8")        
    cv2.fillPoly(mask, [pts],255)                 
    img = cv2.inpaint(img, mask, 3, cv2.INPAINT_NS)
    return img

def crop_image(img, box, margin=0):
    x0, y0 = box[0]
    x1, y1 = box[1] 
    x2, y2 = box[2]
    x3, y3 = box[3] 
    m = margin
    cropped_img = img[int(y0)+m:int(y1)-m,int(x0)+m:int(x2)-m]
    return cropped_img

def add_text_in_box(pimg, text, box, color=None):
    if text is None:
        return pimg
    x0, y0 = box[0]
    x1, y1 = box[1] 
    x2, y2 = box[2]    
    draw=ImageDraw.Draw(pimg)    
    font = find_font(text,x2-x0,y1-y0) #ImageFont.load_default()#ImageFont.truetype('arial.ttf', size=16) #find_font(text,x2-x0,y1-y0)   
    if color is None:        
        color='white'
    draw.text((int(x1),int(y1+y0)/2), text, fill=color, anchor='lm', font=font) 
    return pimg

def add_rectangle_to_box(img, box, rgb=(0,255,0),margin=0):
    x0, y0 = box[0]
    x1, y1 = box[1] 
    x2, y2 = box[2]
    x3, y3 = box[3] 
    m=margin
    cv2.rectangle(img, (int(x0+m),int(y0+m)), (int(x2-m),int(y2-m)), rgb,2)

def test():
    img = read(r'C:\Users\vergn\Desktop\DigitalPixo\trunk\server\api\image\Olga.jpg') 
    box = [[2, 50], [2, 1350], [1200, 1350], [1200, 50]] 
    box2 = [[1300, 50], [1300, 1350], [2200, 1350], [2200, 50]] 
    #c =crop_image(img,  box)    
    #show(c)   
    add_rectangle_to_box(img,  box)
    add_rectangle_to_box(img,  box2)      
    show(img)