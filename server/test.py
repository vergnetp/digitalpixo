import os, sys
import webbrowser
import cv2
import base64, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import lib.translate
import lib.utils as utils

#import app.admin
import app.logic
import app.logic.api_key
#import app.logic.payment
#import api.image.process as image
# put repo/server as the root for imports (assuming this file is in repo/server)
pth = os.path.dirname(os.path.realpath(__file__))
sys.path.append(pth)

#from lazydocs import MarkdownGenerator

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




import zipfile
import os
from xml.etree.ElementTree import ElementTree

from openpyxl import load_workbook
from openpyxl.comments import Comment

def modify_excel_text_all_sheets(file_path, output_path, target_language):
    # Load the workbook
    wb = load_workbook(file_path)
    
    # Iterate over all sheets
    for sheet_name in wb.sheetnames:
        ws = wb[sheet_name]  # Select the worksheet
        
        # todo: put to cache and multi-thread
        # Iterate through all cells in the worksheet
        for row in ws.iter_rows():
            for cell in row:
                if isinstance(cell.value, str):
                    # Replace old_text with new_text
                    new_text = lib.translate.translate_text(cell.value, target_language, 100)
                    cell.value = cell.value.replace(cell.value, new_text)
                if cell.comment:
                    translated_comment = lib.translate.translate_text(cell.comment.text, target_language, 100)       
                    cell.comment.replace(translated_comment)
    
    # Save the modified workbook
    wb.save(output_path)
    print(f"Modified Excel file saved as '{output_path}'.")

def xml_to_pptx(xml_dir, output_pptx):
    with zipfile.ZipFile(output_pptx, 'w') as pptx:
        # Recursively add all files in the xml_dir back into the pptx
        for foldername, subfolders, filenames in os.walk(xml_dir):
            for filename in filenames:
                file_path = os.path.join(foldername, filename)
                pptx.write(file_path, os.path.relpath(file_path, xml_dir))
    
    print(f"PowerPoint saved to {output_pptx}")

def pptx_to_xml(pptx_file, output_dir):
    # Create output directory for XML files
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    # Unzip pptx file
    with zipfile.ZipFile(pptx_file, 'r') as pptx:
        pptx.extractall(output_dir)
    
    print(f"Extracted PowerPoint content to {output_dir}")

def test_ppt():
    target_dir = 'C:\\Users\\Phil\\Downloads'
    ppt_file = f'{target_dir}\\test.pptx'
    xml_file = f'{target_dir}\\test.xml'   
    xml_to_pptx(xml_file, ppt_file)
    return
    pptx_to_xml(ppt_file, xml_file)
    for i in range(1,5):
        slide_path = os.path.join(xml_file, f'ppt/slides/slide{i}.xml')
        lib.translate.translate_document(slide_path, slide_path, 'French')
    xml_to_pptx(xml_file, ppt_file)

# INPUT/OUTPUT PATH
test_file_paths = [
    r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.pdf""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.docx""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.txt""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.xml""",
r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.html"""]

test_language = 'French'
for test_file_path in test_file_paths:
    pass
    #trans.translate_document(test_file_path, '', test_language)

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
    generator = ''#MarkdownGenerator()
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

#add_module_api([lib.stripe.products, lib.stripe.prices, lib.stripe.checkout, lib.stripe.customers])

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
        test_ppt()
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