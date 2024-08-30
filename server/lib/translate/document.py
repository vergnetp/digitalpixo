import os
import uuid
import multiprocessing.pool
import xml.etree.ElementTree as ET
import lxml.html as HTML
import pdf2docx
from docx import Document
import lib.translate as translation
import lib.utils as utils

def convert_pdf_to_docx(pdf_file_path: str, docx_file_path: str):
    """
    Convert a PDF file into a DOCX file.

    Args:
        pdf_file_path (str): The path to the PDF document. E.g. 'root/memoires.pdf'
        docx_file_path (str): The path to the DOCX document to output (including the filename). E.g. 'root/memoires.docx'
    """
    try:
        cv = pdf2docx.Converter(pdf_file_path)
        cv.convert(docx_file_path, start=0, end=None)
    finally:
        cv.close()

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


def translate_docx(docx_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    """
    Translates the content of a DOCX file to the specified target language.

    Args:
        docx_file_path (str): Path to the DOCX file to be translated.
        output_file_path (str): Path where the translated DOCX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    doc = Document(docx_file_path)
    cache = []
    docx_find_segments(doc, cache)
    res = translation.translate_sentences(cache, target_language, translation_model)
    docx_replace_segments(doc, res)
    doc.save(output_file_path)


def translate_pdf(pdf_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    """
    Translates the content of a PDF file to the specified target language.

    Args:
        pdf_file_path (str): Path to the PDF file to be translated.
        output_file_path (str): Path where the translated DOCX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    docx_file_name = f'{str(uuid.uuid4())}.docx'
    docx_file_path = utils.build_path(utils.get_resources_folder(), docx_file_name)
    convert_pdf_to_docx(pdf_file_path, docx_file_path)
    translate_docx(docx_file_path, output_file_path, target_language, translation_model)
    os.remove(docx_file_path)

def translate_txt(txt_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    """
    Translates the content of a TXT file to the specified target language.

    Args:
        txt_file_path (str): Path to the TXT file to be translated.
        output_file_path (str): Path where the translated TXT file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    with open(txt_file_path, 'r', encoding="utf8") as f:
        original = f.read()
    final_content = translation.translate_text(str(original), target_language, logLevel=100, model=translation_model)
    with open(output_file_path, 'w') as f:
        f.write(final_content)

def translate_xml(xml_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    """
    Translates the content of an XML file to the specified target language.

    Args:
        xml_file_path (str): Path to the XML file to be translated.
        output_file_path (str): Path where the translated XML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    tree = ET.parse(xml_file_path)
    cache = []
    for node in tree.iter():
        cache.append(node.text)
    res = translation.translate_sentences(cache, target_language, translation_model)
    for node in tree.iter():
        final_text = res.pop(0)
        node.text = final_text
    tree.write(output_file_path)


def translate_html(html_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):    
    """
    Translates the content of an HTML file to the specified target language.

    Args:
        html_file_path (str): Path to the HTML file to be translated.
        output_file_path (str): Path where the translated HTML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    page = HTML.parse(html_file_path)
    doc = page.getroot()
    cache = []
    for node in doc.iter():
        cache.append(node.text)
    res = translation.translate_sentences(cache, target_language, translation_model)
    for node in doc.iter():
        final_text = res.pop(0)
        node.text = final_text
    page.write(output_file_path)

def translate_image(html_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):    
    """
    Translates the content of an image file to the specified target language.

    Args:
        image_file_path (str): Path to the image file to be translated.
        output_file_path (str): Path where the translated image file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
    """
    import lib.image as im
    segments = im.MODELS.get_segments(img, im.MODELS.GOOGLEOCR, image.source_language, debug=False)
    lines = im.identify_sentences(segments)
    sentences = [line[0] for line in lines]
    res = translation.translate_sentences(sentences, target_language, translation_model)
    po_img = im.cv_to_pil(img)
    for i, segment in enumerate(lines):
        box = segment[1]
        translated_text = res[i]
        if translated_text:
            color = im.get_text_color(im.crop_image(o_img, box, margin=0))
            po_img = im.add_text_in_box(po_img, translated_text, box, color)
    im.save_pil(pimg, img_name)

def translate_document(input_file_path: str, output_file_path: str='', target_language: str='English', translation_model: str='google'):
    """
    Translates the content of a document (PDF, DOCX, XML, HTML, or TXT) to the specified target language.

    Args:
        input_file_path (str): Path to the document to be translated.
        output_file_path (str): Path where the translated document will be saved. If not provided, it will be generated based on the input file path.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.

    Raises:
        Exception: If the file format is not supported.
    """
    ext = os.path.splitext(input_file_path)[-1]    
    if not output_file_path:
        extra = '_translated' if ext != '.pdf' else '_translated_pdf.docx'
        output_file_path = input_file_path.replace(f'{ext}', f'_{target_language}{extra}')
    
    if ext == '.pdf':
        return translate_pdf(input_file_path, output_file_path, target_language, translation_model)
    if ext == '.docx':
        return translate_docx(input_file_path, output_file_path, target_language, translation_model)
    if ext == '.xml':
        return translate_xml(input_file_path, output_file_path, target_language, translation_model)
    if ext == '.html':
        return translate_html(input_file_path, output_file_path, target_language, translation_model)
    if ext == '.txt':
        return translate_txt(input_file_path, output_file_path, target_language, translation_model)
    
    raise Exception(f'{ext} is not supported.')
