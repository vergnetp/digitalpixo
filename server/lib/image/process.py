import cv2
import base64
import re
import numpy as np
from io import BytesIO
from typing import Any, Union
from PIL import Image, ImageDraw, ImageFont
import lib.utils as utils
import lib.log as logger
from lib.errors import TrackError

def get_text_color(img, debug=False):
    """
    Determine the most dominant color used in the text within an image.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        debug (bool): Whether to print debug information. Defaults to False.

    Returns:
        tuple: The RGB color of the text within the image.
    """
    try:
        if not img.any():
            return (0, 0, 0)
        
        o_img = cv_to_pil(img).convert('RGB')
        g_img = o_img.convert("L")
        THRESHOLD_VALUE = 100
        pimg = g_img.point(lambda x: 255 if x > THRESHOLD_VALUE else 0, mode='1')
    
        if len(pimg.getcolors()) == 1:
            THRESHOLD_VALUE = 200
            pimg = g_img.point(lambda x: 255 if x > THRESHOLD_VALUE else 0, mode='1')
        
        dominance = get_background_color(pimg)
        if isinstance(dominance, tuple):
            is_light = sum(dominance) > 128 * 3
        else:
            is_light = dominance > 128
        
        if debug:
            print(f'is_light: {str(is_light)}')
        
        target_color = 0 if is_light else 255
        pixels = list(pimg.getdata())
        cache = []
        
        for i in range(len(pixels) - 2):
            if pixels[i] == target_color and pixels[i + 1] == target_color and pixels[i + 2] == target_color:
                cache.append(i + 1)
                if len(cache) > 200:
                    break
        
        pixels = list(o_img.getdata())
        text_color = [0, 0, 0]
        
        for i in range(len(pixels)):
            if i in cache:
                r, g, b = pixels[i]
                text_color[0] += r
                text_color[1] += g
                text_color[2] += b
        
        if len(cache) > 0:
            text_color = tuple([int(c / len(cache)) for c in text_color])
        else:
            text_color = tuple(text_color)
        
        if abs(sum(text_color) - sum(dominance)) < 300:
            print('not good')
        
        return text_color
    except Exception as e:
        raise TrackError(e)

def read(img_path: Union[str, bytes]) -> Any:
    """
    Reads an image from a file path or byte data.

    Args:
        img_path (str|bytes): The image source. Can be a file path (str) or byte data (bytes).

    Returns:
        numpy.ndarray: The image in BGR format.

    Raises:
        TrackError: If an error occurs during reading the image.
    """
    try:
        # If input is a file path (str)
        if isinstance(img_path, str):
            img = cv2.imread(img_path)
        
        # If input is bytes
        elif isinstance(img_path, bytes):
            # Convert bytes to numpy array
            nparr = np.frombuffer(img_path, np.uint8)
            # Decode the image from the byte data
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

        # If none of the above, raise an error
        else:
            raise TypeError("Unsupported image source type")

        # Check if the image was loaded successfully
        if img is None:
            raise ValueError("Failed to load image")

        return img

    except Exception as e:
        raise TrackError(e)

def show(img):
    """
    Display an image.

    Args:
        img (numpy.ndarray): The input image in BGR format.
    """
    try:
        pimg = cv_to_pil(img)
        pimg.show()
    except Exception as e:
        raise TrackError(e)
    
def pil_image_to_bytes(image: Image.Image, format: str = "PNG") -> bytes:
    """
    Convert a PIL Image to bytes.

    Args:
        image (Image.Image): The PIL Image to convert.
        format (str): The image format to use (default is "PNG").

    Returns:
        bytes: The image as bytes.
    """
    with BytesIO() as output:
        image.save(output, format=format)
        return output.getvalue()    

    
def cv_to_pil(img):
    """
    Convert an OpenCV image (BGR) to a PIL image (RGB).

    Args:
        img (numpy.ndarray): The input image in BGR format.

    Returns:
        PIL.Image.Image: The converted PIL image in RGB format.
    """
    try:
        #if not img.any():
            #return img
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        pimg = Image.fromarray(img_rgb)
        return pimg
    except Exception as e:
        raise TrackError(e)
    
def save_pil(pimg, name):
    """
    Save a PIL image to a file.

    Args:
        pimg (PIL.Image.Image): The input PIL image.
        name (str): The file name to save the image to.
    """
    try:
        pimg.save(name)
    except Exception as e:
        raise TrackError(e)
    
def pil_to_cv(pimg):
    """
    Convert a PIL image (RGB) to an OpenCV image (BGR).

    Args:
        pimg (PIL.Image.Image): The input PIL image in RGB format.

    Returns:
        numpy.ndarray: The converted OpenCV image in BGR format.
    """
    try:
        img = np.array(pimg.convert('RGB'))[:, :, ::-1].copy()
        return img
    except Exception as e:
        raise TrackError(e)
    
def save_image(img, name):
    """
    Save an OpenCV image to a file.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        name (str): The file name to save the image to.
    """
    try:
        if img is None or img.size == 0:
            print(f'{name} is empty!')
            return
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        cv2.imwrite(name, img_rgb, [cv2.IMWRITE_JPEG_QUALITY, 100])
    except Exception as e:
        raise TrackError(e)
    
def cv_to_string(img):
    """
    Convert an OpenCV image to a Base64 encoded string.

    Args:
        img (numpy.ndarray): The input image in BGR format.

    Returns:
        str: The Base64 encoded image as a string.
    """
    try:
        st = base64.b64encode(cv2.imencode('.png', img)[1]).decode()
        st = f'data:image/png;base64,{st}' + '=' * (-len(st) % 4)
        return st
    except Exception as e:
        raise TrackError(e)
    
def decode_base64(data, altchars=b'+/'):
    """
    Decode a Base64 encoded string.

    Args:
        data (bytes): The Base64 encoded data.
        altchars (bytes, optional): Alternative characters for the encoding. Defaults to b'+/'.

    Returns:
        bytes: The decoded data.
    """
    try:
        data = re.sub(rb'[^a-zA-Z0-9%s]+' % altchars, b'', data)  # Normalize
        missing_padding = len(data) % 4
        if missing_padding:
            data += b'=' * (4 - missing_padding)
        return base64.b64decode(data, altchars)
    except Exception as e:
        raise TrackError(e)

def fix_base64_padding(b64_string):
    """
    Fix the padding for a Base64 encoded string.

    Args:
        b64_string (str): The Base64 encoded string.

    Returns:
        str: The Base64 encoded string with correct padding.
    """
    try:
        b64_string = b64_string.split("base64,")[1]
        res = b64_string + '=' * (-len(b64_string) % 4)
        return res
    except Exception as e:
        raise TrackError(e)
    
def string_to_cv(st):
    """
    Convert a Base64 encoded string back to an OpenCV image.

    Args:
        st (str): The Base64 encoded image string.

    Returns:
        numpy.ndarray: The decoded image in BGR format.
    
    Raises:
        ValueError: If the image cannot be decoded.
    """
    try:
        jpg_original = fix_base64_padding(st)
        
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
    except Exception as e:
        raise TrackError(e)
    
def get_dominant_color(pil_img):
    """
    Get the dominant color of a PIL image.

    Args:
        pil_img (PIL.Image.Image): The input PIL image in RGB format.

    Returns:
        tuple: The dominant RGB color in the image.
    """
    try:
        img = pil_img.copy().convert("RGB")
        dominant_color = sorted(list(img.getcolors(img.size[0] * img.size[1])))[-1][1]
        return dominant_color
    except Exception as e:
        raise TrackError(e)
    
def get_background_color(pil_img):
    """
    Calculate the background color by averaging the colors of the four corners.

    Args:
        pil_img (PIL.Image.Image): The input PIL image in RGB format.

    Returns:
        tuple: The average RGB color of the image corners.
    """
    try:
        img = pil_img.convert("RGB")
        corners = [img.getpixel((0, 0)), img.getpixel((0, img.size[1] - 1)),
                img.getpixel((img.size[0] - 1, img.size[1] - 1)), img.getpixel((img.size[0] - 1, 0))]
        r_avg = sum([c[0] for c in corners]) // 4
        g_avg = sum([c[1] for c in corners]) // 4
        b_avg = sum([c[2] for c in corners]) // 4
        return (r_avg, g_avg, b_avg)
    except Exception as e:
        raise TrackError(e)
    
def split(img, nb=2):
    """
    Split an image into horizontal parts.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        nb (int): The number of parts to split the image into. Defaults to 2.

    Returns:
        list of numpy.ndarray: A list of the split images.
    """
    try:
        height = img.shape[0]
        part_height = height // nb
        return [img[i * part_height:(i + 1) * part_height, :] for i in range(nb)]
    except Exception as e:
        raise TrackError(e)
    
def merge(splits):
    """
    Merge multiple image parts back into a single image.

    Args:
        splits (list of numpy.ndarray): The list of split images.

    Returns:
        numpy.ndarray: The merged image in BGR format.
    """
    try:
        return np.concatenate(splits, axis=0)
    except Exception as e:
        raise TrackError(e)
    
def load_font(name, size=1):
    """
    Load a font from a file.

    Args:
        name (str): The name of the font file.
        size (int): The size of the font. Defaults to 1.

    Returns:
        PIL.ImageFont.ImageFont: The loaded font.
    """
    try:
        path = utils.lib.utils.path.build_relative_path('fonts', 'ofl', 'lato', 'Lato-Regular.ttf')
        try:
            return ImageFont.truetype(path, size=size)
        except IOError:
            print(f'Could not find font {path}, falling back to default.')
            return ImageFont.load_default()
    except Exception as e:
        raise TrackError(e)
    
def get_main_color(img, nbColors=256):
    """
    Get the most common color from an image.

    Args:
        img (PIL.Image.Image): The input PIL image in RGB format.
        nbColors (int): The number of colors to consider. Defaults to 256.

    Returns:
        tuple: The most common RGB color in the image.

    Raises:
        Exception: If there are too many colors to process.
    """
    try:
        colors = img.getcolors(nbColors)
        if colors is None:
            raise Exception("Too many colors in the image")
        max_occurence, most_present = max(colors, key=lambda x: x[0])
        return most_present
    except Exception as e:
        raise TrackError(e)
    
def find_font(word, width, height):
    """
    Find the font size that fits a given word within specified dimensions.

    Args:
        word (str): The text to fit in the box.
        width (int): The maximum width of the text box.
        height (int): The maximum height of the text box.

    Returns:
        PIL.ImageFont.ImageFont: The font object with appropriate size.
    """
    try:
        file_name = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts', 'DejaVuSans.ttf')
        font = ImageFont.truetype(file_name, 1)
        
        for size in range(1, 150):
            font = ImageFont.truetype(file_name, size)
            left, top, right, bottom = font.getbbox(word)
            if (right - left) >= width - 1 or (bottom - top) >= height - 1:
                break
        
        return font
    except Exception as e:
        raise TrackError(e)
    
def pre_process(img):
    """
    Apply a series of image processing techniques to enhance image features.

    Args:
        img (numpy.ndarray): The input image in BGR format.

    Returns:
        numpy.ndarray: The processed image in BGR format.
    """
    try:
        img = cv2.resize(img, None, fx=1.2, fy=1.2, interpolation=cv2.INTER_CUBIC)
        img = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        mask = np.zeros(img.shape, dtype=np.uint8)
        ret = cv2.bitwise_not(img, mask)
        
        kernel = np.ones((1, 1), np.uint8)
        img = cv2.dilate(img, kernel, iterations=1)
        img = cv2.erode(img, kernel, iterations=1)
        img = cv2.threshold(cv2.GaussianBlur(img, (5, 5), 0), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
        img = cv2.threshold(cv2.bilateralFilter(img, 5, 75, 75), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
        img = cv2.threshold(cv2.medianBlur(img, 3), 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
        img = cv2.adaptiveThreshold(cv2.GaussianBlur(img, (5, 5), 0), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
        img = cv2.adaptiveThreshold(cv2.bilateralFilter(img, 9, 75, 75), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
        img = cv2.adaptiveThreshold(cv2.medianBlur(img, 3), 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 2)
        
        return img
    except Exception as e:
        raise TrackError(e)
    
def remove_text_from_box(img, box, margin_x=0, margin_y=0):
    """
    Remove text within a specified box by inpainting.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        box (list of tuple): The box coordinates in the format [[x0, y0], [x1, y1], [x2, y2], [x3, y3]].
        margin_x (int): Horizontal margin around the box. Defaults to 0.
        margin_y (int): Vertical margin around the box. Defaults to 0.

    Returns:
        numpy.ndarray: The image with text removed from the box.
    """
    try:
        x0, y0 = box[0]
        x1, y1 = box[1]
        x2, y2 = box[2]
        x3, y3 = box[3]
        mx = margin_x
        my = margin_y
        pts = np.array([[x0 + mx, y0 + my], [x1 + mx, y1 - my], [x2 - mx, y2 - my], [x3 - mx, y3 + my]], dtype="int32")
        mask = np.zeros(img.shape[:2], dtype="uint8")
        cv2.fillPoly(mask, [pts], 255)
        img = cv2.inpaint(img, mask, 3, cv2.INPAINT_NS)
        return img
    except Exception as e:
        raise TrackError(e)
    
def crop_image(img, box, margin=0):
    """
    Crop an image to the specified box with an optional margin.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        box (list of tuple): The box coordinates in the format [[x0, y0], [x1, y1], [x2, y2], [x3, y3]].
        margin (int): Margin around the box. Defaults to 0.

    Returns:
        numpy.ndarray: The cropped image in BGR format.
    """
    try:
        x0, y0 = box[0]
        x1, y1 = box[1]
        x2, y2 = box[2]
        x3, y3 = box[3]
        m = margin
        return img[int(y0) + m:int(y1) - m, int(x0) + m:int(x2) - m]
    except Exception as e:
        raise TrackError(e)
    
def add_text_in_box(pimg, text, box, color=None):
    """
    Add text to a PIL image within a specified box.

    Args:
        pimg (PIL.Image.Image): The input PIL image.
        text (str): The text to add.
        box (list of tuple): The box coordinates in the format [[x0, y0], [x1, y1], [x2, y2], [x3, y3]].
        color (str or tuple): The color of the text. Defaults to 'white' if None.

    Returns:
        PIL.Image.Image: The PIL image with the text added.
    """
    try:
        if text is None:
            return pimg
        x0, y0 = box[0]
        x1, y1 = box[1]
        x2, y2 = box[2]
        draw = ImageDraw.Draw(pimg)
        font = find_font(text, x2 - x0, y1 - y0)
        color = color or 'white'
        draw.text((int(x1), (int(y1 + y0) // 2)), text, fill=color, anchor='lm', font=font)
        return pimg
    except Exception as e:
        raise TrackError(e)
    
def add_rectangle_to_box(img, box, rgb=(0, 255, 0), margin=0):
    """
    Draw a rectangle around a specified box in an image.

    Args:
        img (numpy.ndarray): The input image in BGR format.
        box (list of tuple): The box coordinates in the format [[x0, y0], [x1, y1], [x2, y2], [x3, y3]].
        rgb (tuple): The RGB color of the rectangle. Defaults to green.
        margin (int): Margin around the box. Defaults to 0.
    """
    try:
        x0, y0 = box[0]
        x1, y1 = box[1]
        x2, y2 = box[2]
        x3, y3 = box[3]
        m = margin
        cv2.rectangle(img, (int(x0 + m), int(y0 + m)), (int(x2 - m), int(y2 - m)), rgb, 2)
    except Exception as e:
        raise TrackError(e)
    
def test():
    """
    Test function to demonstrate the use of various image processing functions.
    """
    img = read(r'C:\Users\vergn\Desktop\DigitalPixo\trunk\server\api\image\Olga.jpg')
    box = [[2, 50], [2, 1350], [1200, 1350], [1200, 50]]
    box2 = [[1300, 50], [1300, 1350], [2200, 1350], [2200, 50]]
    add_rectangle_to_box(img, box)
    add_rectangle_to_box(img, box2)
    show(img)
