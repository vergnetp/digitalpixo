import os
import uuid
import multiprocessing.pool
import xml.etree.ElementTree as ET
import pdf2docx
from docx import Document
import lib.translate as translation
import lib.utils as utils

def convert_pdf_to_docx(pdf_file_path: str, docx_file_path: str):
    """
    Convert the pdf file int a docx file

    Args:
        pdf_file_path (str): The path to the pdf document. E.g. 'root/memoires.pdf'
        docx_file_path (str): The path to the docx document to output (including the filename). E.g. 'root/memoires.docx'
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

def translate_sentences(sentences: list=[], target_language: str='English', translation_model: str='google'):
    wait_time=100 #translation external api call
    compute_time=10
    nb_threads = int(os.cpu_count()*(1+wait_time/compute_time))
    def _translate(original):
        if original is None or str(original) == '':
            return original
        return translation.translate_text(str(original), target_language, logLevel=0, model=translation_model)
    pool=multiprocessing.pool.ThreadPool(nb_threads)
    res = pool.map(_translate, sentences)
    return res

def translate_docx(docx_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    doc = Document(docx_file_path)
    cache = []
    docx_find_segments(doc, cache)
    res = translate_sentences(cache, target_language, translation_model)
    docx_replace_segments(doc, res)
    doc.save(output_file_path)

def translate_pdf(pdf_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    docx_file_name = f'{str(uuid.uuid4())}.docx'
    docx_file_path = utils.build_path(utils.get_resources_folder(), docx_file_name)
    convert_pdf_to_docx(pdf_file_path, docx_file_path)
    translate_docx(docx_file_path, output_file_path, target_language, translation_model)
    os.remove(docx_file_path)

def translate_txt(txt_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    with open(txt_file_path, 'r', encoding="utf8") as f:
        original = f.read()
    #sentences = original.split('.')
    #res = translate_sentences(sentences, target_language, translation_model)
    #final_content = '.'.join(res)
    final_content = translation.translate_text(str(original), target_language, logLevel=100, model=translation_model)
    with open(output_file_path, 'w') as f:
        f.write(final_content)

def translate_xml(xml_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    tree = ET.parse(xml_file_path)
    cache = []
    for node in tree.iter():
        cache.append(node.text)
    res = translate_sentences(cache, target_language, translation_model)
    for node in tree.iter():
        final_text = res.pop(0)
        node.text = final_text
    tree.write(output_file_path)

def translate_html(html_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google'):
    import lxml.html as h
    page = h.parse(html_file_path)
    doc = page.getroot()
    cache = []
    for node in doc.iter():
        cache.append(node.text)
    res = translate_sentences(cache, target_language, translation_model)
    for node in doc.iter():
        final_text = res.pop(0)
        node.text = final_text
    page.write(output_file_path)

def translate(input_file_path: str, output_file_path: str='', target_language: str='English', translation_model: str='google'):
    ext = os.path.splitext(input_file_path)[-1]    
    if output_file_path == '' or output_file_path is None:
        extra = ext        
        if ext == '.pdf':
            extra = '_pdf.docx'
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