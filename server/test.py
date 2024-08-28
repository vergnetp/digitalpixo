import os, sys
import webbrowser
import cv2
import base64, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import lib.utils as utils

#import app.admin
import app.logic
import app.logic.api_key
#import app.logic.payment
#import api.image.process as image
# put repo/server as the root for imports (assuming this file is in repo/server)
pth = os.path.dirname(os.path.realpath(__file__))
sys.path.append(pth)

from lazydocs import MarkdownGenerator

import lib.email as emailer
import lib.log as logger
import lib.stripe as stripe
import lib.stripe.prices
import lib.stripe.products
import lib.stripe.checkout
import lib.stripe.customers
import lib.utils as utils
import lib.database as database
from lib.errors import Error, TrackError
import lib.translate as trans


import lib.stripe as stripe



# INPUT/OUTPUT PATH
pdf_path = r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test_input.pdf"""
output_path = r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\res.docx"""
output_path2 = r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\res3.docx"""
from pdf2docx import Converter
import pdf2docx

def convert_pdf_to_docx(pdf_file, docx_file):
    cv = Converter(pdf_file)
    cv.convert(docx_file, start=0, end=None)
    cv.close()
convert_pdf_to_docx(pdf_path,output_path)
print('word ready')

import re
from docx import Document
import multiprocessing.pool

def docx_find_segments(doc_obj, cache=[]):
    for p in doc_obj.paragraphs:
        inline = p.runs        
        for i in range(len(inline)):
            original = str(inline[i].text)
            if original != '' and original != '\t' and original != '\n':
                cache.append(original)
    for table in doc_obj.tables:
        for row in table.rows:
            for cell in row.cells:
                docx_find_segments(cell, cache)

def docx_replace_segments(doc_obj, cache=[]):
    for p in doc_obj.paragraphs:
        inline = p.runs     
        for i in range(len(inline)):
            original = str(inline[i].text)
            if original != '' and original != '\t' and original != '\n':
                replace = cache.pop(0)
                inline[i].text = replace
    for table in doc_obj.tables:
        for row in table.rows:
            for cell in row.cells:                
                docx_replace_segments(cell, cache)


doc = Document(output_path)
cache = []
docx_find_segments(doc, cache)
wait_time=100 #google service
compute_time=10 #ocr time 
nb_threads = int(os.cpu_count()*(1+wait_time/compute_time))

def _translate(original):
    #return original
    return trans.translate_text(original, 'Russian', 0) 
          
pool=multiprocessing.pool.ThreadPool(nb_threads)
res = pool.map(_translate, cache)
docx_replace_segments(doc, res)
doc.save(output_path2)



def detect_text(path):
    """Detects text in the file."""
    from google.cloud import vision

    client = vision.ImageAnnotatorClient()

    with open(path, "rb") as image_file:
        content = image_file.read()

    image = vision.Image(content=content)

    response = client.text_detection(image=image)
    texts = response.text_annotations
    print("Texts:")

    for text in texts:
        print(f'\n"{text.description}"')

        vertices = [
            f"({vertex.x},{vertex.y})" for vertex in text.bounding_poly.vertices
        ]

        print("bounds: {}".format(",".join(vertices)))

    if response.error.message:
        raise Exception(
            "{}\nFor more info on error messages, check: "
            "https://cloud.google.com/apis/design/errors".format(response.error.message)
        )

def test_image():
    import cv2
    import lib.image.process as im
    o_img=im.read('trunk/server/api/image/red.jpg')  
    o_img=cv2.cvtColor(o_img, cv2.COLOR_BGR2RGB)  
    img = cv2.cvtColor(o_img, cv2.COLOR_BGR2GRAY)
    (_, bw_img) = cv2.threshold(img, 127, 255, cv2.THRESH_BINARY)
    pimg=Image.fromarray(bw_img)   
    pixels = list(pimg.getdata())    
    for i in range(len(pixels)):
        if pixels[i]==0:
            break 
    pimg = Image.fromarray(o_img)
    pixels = list(pimg.getdata())
    text_colour = pixels[i]    
    print(text_colour)
   




def add_module_api(modules):
    generator = MarkdownGenerator()
    doc = ''
    for module in modules:
        doc += generator.import2md(module)
    module = modules[0]
    parent = utils.get_file_parent_folder(module.__file__)
    readme = utils.build_path(parent,'readme.md')
    with open(readme, 'r') as f:
        before = f.read()
        tokens = before.split('# API\n')
        after = '# API\n'.join([tokens[0], doc])
    with open(readme, 'w') as f:
        f.write(after)

add_module_api([lib.stripe.products, lib.stripe.prices, lib.stripe.checkout, lib.stripe.customers])

def get_data():
    try:
        try:
            f=open('my database','r')
        except Exception as e:
            raise Error(e, description='Connection to "my database" failed',action='check inner exception')
        return f.read()
    except Exception as e:
        raise TrackError(e)

def pass_through():
    try:
        return get_data()
    except Exception as e:
        raise TrackError(e)

def appli():
    try:
        data = pass_through()
    except Exception as e:
        raise Error(e, description='could not get data from database', action='cancel the order', critical=True)

def api():
    try:
        appli()
    except Exception as e:
        raise Error(e, description='Internal Error', action='Please try again later')


def run():       
    try:
        test_image()
        return
        #api()   
                       
        status = app.admin.check_systems()
        if status is True:
            logger.log('Systems are all up and running.')
            app.admin.delete_app()
            app.admin.prepare_app(True)
        else:
            logger.log('Cannot launch the app as all systems are not up and running.')
        return 
        (order_url, order_id) = app.logic.payment.create_checkout('Business Pack')
        webbrowser.open(order_url)    
        import time   
        time.sleep(10)
        is_paid =  False
        while not is_paid:
            try:
                order = app.logic.payment.finalize_order(order_id, app.logic.api_key.process_order)
                is_paid =  True
                print('{0} successfully paid'.format(order.get('customer','unknown customer')))
            except:
                time.sleep(10)
                pass
        print('THE END')
    except Exception as e:        
        print(e)
        

run()