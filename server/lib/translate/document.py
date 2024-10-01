import os
import uuid
import glob
import platform
import subprocess
import shutil
from typing import Callable
import numpy as np
import lib.image as im
import lib.translate as translation
import lib.utils as utils
from lib.errors import TrackError
import xml.etree.ElementTree as ET # xml
import lxml.html as HTML # html
import pdf2docx # pdf
from docx import Document # docx
import zipfile # pptx
from openpyxl import load_workbook # xlsx

def get_libreoffice_path():
    """
    Locates the LibreOffice 'soffice' executable in a platform-independent way.
    :return: The path to the 'soffice' executable or None if not found.
    """
    # Try to locate 'soffice' in PATH
    libreoffice_exec = shutil.which("soffice")

    if libreoffice_exec:
        return libreoffice_exec

    # If not found, handle platform-specific cases
    system = platform.system()
    
    if system == 'Windows':
        # Common Windows installation paths
        possible_paths = [
            r"C:\Program Files\LibreOffice\program\soffice.exe",
            r"C:\Program Files (x86)\LibreOffice\program\soffice.exe"
        ]
    elif system == 'Darwin':  # macOS
        # Default macOS LibreOffice path
        possible_paths = ['/Applications/LibreOffice.app/Contents/MacOS/soffice']
    else:  # Linux or other UNIX-like systems
        # If not found via 'which', rely on '/usr/bin/libreoffice'
        possible_paths = ['/usr/bin/libreoffice', '/usr/local/bin/libreoffice']

    # Check for executable in the possible paths
    for path in possible_paths:
        if os.path.exists(path):
            return path

    return None

def translate_xlsx(xlsx_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:
    """
    Translates the content of a XLSX file to the specified target language.

    Args:
        docx_file_path (str): Path to the XLSX file to be translated.
        output_file_path (str): Path where the translated XLSX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """
    try:
        cache = [] 
        wb = load_workbook(xlsx_file_path, read_only=False, keep_vba=True, keep_links=True, rich_text=True)
        onProgressChanged(20)
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            for row in ws.iter_rows():
                for cell in row:
                    if isinstance(cell.value, str):
                        cache.append(cell.value)
                    if cell.comment:
                        cache.append(cell.comment.text)
        onProgressChanged(30)
        res = translation.translate_sentences(cache, target_language, translation_model, delete_only)
        onProgressChanged(80)
        for sheet_name in wb.sheetnames:
            ws = wb[sheet_name]
            for row in ws.iter_rows():
                for cell in row:
                    if isinstance(cell.value, str):
                        replace = res.pop(0)                   
                        cell.value = cell.value.replace(cell.value, replace)
                    if cell.comment:
                        replace = res.pop(0)                                     
                        cell.comment.replace(replace)
        wb.save(output_file_path)  
    except Exception as e:
        raise TrackError(e)

def xml_to_pptx(xml_dir:str, output_pptx:str) -> None:  
    """
    Converts an XML directory back into a PowerPoint (.pptx) file.
    
    This function takes a directory containing the unzipped XML components
    of a PowerPoint file and creates a new PowerPoint (.pptx) file by
    compressing the files back into a .zip format.

    Args:
        xml_dir (str): Path to the directory containing the XML files and folders 
                       representing the structure of the PowerPoint.
        output_pptx (str): Output path for the resulting .pptx file.
    """
    try:
        with zipfile.ZipFile(output_pptx, 'w') as pptx:
            for foldername, subfolders, filenames in os.walk(xml_dir):
                for filename in filenames:
                    file_path = os.path.join(foldername, filename)
                    pptx.write(file_path, os.path.relpath(file_path, xml_dir))
    except Exception as e:
        raise TrackError(e)


def pptx_to_xml(pptx_file_path: str, output_dir: str) -> None:  
    """
    Extracts the contents of a PowerPoint (.pptx) file to an XML directory structure.
    
    This function unzips the contents of a .pptx file (since .pptx is a zipped file containing XML)
    into a specified directory. The resulting directory will contain all the XML files and other 
    related resources that comprise the PowerPoint.

    Args:
        pptx_file_path (str): Path to the .pptx file to be extracted.
        output_dir (str): Directory where the extracted XML structure will be saved.
    """
    try:
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
        with zipfile.ZipFile(pptx_file_path, 'r') as pptx:
            pptx.extractall(output_dir)
    except Exception as e:
        raise TrackError(e)


def translate_pptx(pptx_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:
    """
    Translates the content of a PPTX file to the specified target language.

    Args:
        docx_file_path (str): Path to the PPTX file to be translated.
        output_file_path (str): Path where the translated PPTX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """
    try:
        temp_xml = utils.build_path(utils.get_temp_folder(), f'{uuid.uuid4()}.xml') # will be a folder
        pptx_to_xml(pptx_file_path, temp_xml)
        slides = glob.glob(utils.build_path(temp_xml, 'ppt', 'slides', '*.xml'))
        for slide in slides:        
            translation.translate_document(slide, slide, target_language, translation_model, delete_only)
        xml_to_pptx(temp_xml, output_file_path)
        import threading
        def _delete(folder):
            utils.safe_remove_directory(folder)
        thread = threading.Thread(target=_delete, args=[temp_xml])
        thread.start()
    except Exception as e:
        raise TrackError(e)


def convert_pdf_to_docx(pdf_file_path: str, docx_file_path: str) -> None:
    """
    Convert a PDF file into a DOCX file.

    Args:
        pdf_file_path (str): The path to the PDF document. E.g. 'root/memoires.pdf'
        docx_file_path (str): The path to the DOCX document to output (including the filename). E.g. 'root/memoires.docx'
    """
    try:
        cv = pdf2docx.Converter(pdf_file_path)
        cv.convert(docx_file_path, start=0, end=None)
        print('++++++++++++++++++++++++++++')
        print(f'Should have create the docx file: {docx_file_path} (from {pdf_file_path})')
    except Exception as e:
        raise TrackError(e)
    finally:
        cv.close()

def convert_to_pdf(input_file_path: str, pdf_file_path: str) -> None:
    """
    Convert a DOCX, PPTX, or XLSX file into a PDF file.

    Args:
        input_file_path (str): The path to the document to convert (including the filename). E.g. 'root/memoires.docx'
        pdf_file_path (str): The path to the PDF document (including the filename). E.g. 'root/memoires.pdf'
    """
    # Determine the LibreOffice executable based on the platform
    try:
        libreoffice_exec = get_libreoffice_path()
        if not libreoffice_exec:
            raise Exception("Cannot convert file to PDF as LibreOffice executable not found. Please install LibreOffice.")
        
        # Build the command to call LibreOffice for the conversion
        command = [
            libreoffice_exec,
            '--headless',  # Run in headless mode to avoid launching the GUI
            '--convert-to', 'pdf:writer_pdf_Export',  # Specify the PDF export filter
            '--outdir', os.path.dirname(pdf_file_path),  # Specify the output directory
            input_file_path  # The file to convert (DOCX, PPTX, XLSX)
        ]

        # Execute the conversion command
        subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        
        # Move the converted file to the specified output path
        # Since LibreOffice creates the PDF in the output directory, construct the PDF file path
        file_extension = os.path.splitext(input_file_path)[1]
        output_pdf_path = os.path.join(os.path.dirname(pdf_file_path), os.path.basename(input_file_path).replace(file_extension, '.pdf'))
        os.rename(output_pdf_path, pdf_file_path)

    except subprocess.CalledProcessError as e:
        print("Error output:", e.stderr.decode())
        result = subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        print("stdout:", result.stdout.decode())
        print("stderr:", result.stderr.decode())
        raise TrackError(Exception(f"Error converting file to PDF: {input_file_path}: {e}"))
    
def docx_find_segments(doc_obj, cache=[]) -> None:
    try:
        for p in doc_obj.paragraphs:
            inline = p.runs        
            for i in range(len(inline)):
                original = str(inline[i].text)
                if original != '' and original != '\t' and original != '\n' and original != '•':
                    cache.append(original)
        for table in doc_obj.tables:
            for row in table.rows:
                for cell in row.cells:
                    docx_find_segments(cell, cache)
    except Exception as e:
        raise TrackError(e)


def docx_replace_segments(doc_obj, cache=[], delete_only: bool=False) -> None:
    if len(cache) == 0:
        return
    try:
        for p in doc_obj.paragraphs:
            inline = p.runs     
            for i in range(len(inline)):
                original = str(inline[i].text)
                if original != '' and original != '\t' and original != '\n' and original != '•':
                    replace = cache.pop(0)                
                    if delete_only:
                        inline[i].text = ''
                    else:
                        inline[i].text = replace
        for table in doc_obj.tables:
            for row in table.rows:
                for cell in row.cells:                
                    docx_replace_segments(cell, cache)
    except Exception as e:
        raise TrackError(e)

def translate_docx(docx_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:
    """
    Translates the content of a DOCX file to the specified target language.

    Args:
        docx_file_path (str): Path to the DOCX file to be translated.
        output_file_path (str): Path where the translated DOCX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """    
    try:
        doc = Document(docx_file_path)
        cache = []
        docx_find_segments(doc, cache)
        sep = ' '
        if 'Chinese' in target_language: # should be source_language somehow
            sep = ''
        context = sep.join(cache)
        onProgressChanged(40)
        #translation_model='openai' #todo delete
        res = translation.translate_sentences(cache, target_language, translation_model, delete_only, context)
        onProgressChanged(80)
        docx_replace_segments(doc, res, delete_only)
        doc.save(output_file_path)
    except Exception as e:
        raise TrackError(e)

def translate_pdf(pdf_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%"), editable: bool=False) -> None:
    """
    Translates the content of a PDF file to the specified target language.

    Args:
        pdf_file_path (str): Path to the PDF file to be translated.
        output_file_path (str): Path where the translated DOCX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
        editable (bool): wether to keep the result in an editable format (e.g. docx for pdf). Defaults to False.
    """    
    try:
        docx_file_name = f'{str(uuid.uuid4())}_temp.docx'
        docx_file_path = utils.build_path(utils.get_temp_folder(), docx_file_name)
        convert_pdf_to_docx(pdf_file_path, docx_file_path) 
        onProgressChanged(20)   
        translate_docx(docx_file_path, docx_file_path, target_language, translation_model, delete_only) 
        if editable:
            output_file_path.replace('.pdf', '.docx')
            translate_docx(docx_file_path, output_file_path, target_language, translation_model, delete_only) 
        else:
            translate_docx(docx_file_path, docx_file_path, target_language, translation_model, delete_only) 
            convert_to_pdf(docx_file_path, output_file_path)
        #os.remove(docx_file_path)
    except Exception as e:
        raise TrackError(e)

def translate_txt(txt_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:
    """
    Translates the content of a TXT file to the specified target language.

    Args:
        txt_file_path (str): Path to the TXT file to be translated.
        output_file_path (str): Path where the translated TXT file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """
    try:
        with open(txt_file_path, 'r', encoding="utf8") as f:
            original = f.read()
        if delete_only:
            final_content = ''
        else:
            final_content = translation.translate_text(str(original), target_language, logLevel=100, model=translation_model)
        onProgressChanged(80)
        with open(output_file_path, 'w') as f:
            f.write(final_content)
    except Exception as e:
        raise TrackError(e)

def translate_xml(xml_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:
    """
    Translates the content of an XML file to the specified target language.

    Args:
        xml_file_path (str): Path to the XML file to be translated.
        output_file_path (str): Path where the translated XML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """
    try:
        tree = ET.parse(xml_file_path)
        cache = []
        for node in tree.iter():
            cache.append(node.text)
        onProgressChanged(30)
        res = translation.translate_sentences(cache, target_language, translation_model, delete_only)
        onProgressChanged(80)
        for node in tree.iter():
            final_text = res.pop(0)
            node.text = final_text
        tree.write(output_file_path)
    except Exception as e:
        raise TrackError(e)

def translate_html(html_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:    
    """
    Translates the content of an HTML file to the specified target language.

    Args:
        html_file_path (str): Path to the HTML file to be translated.
        output_file_path (str): Path where the translated HTML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Wether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
    """
    try:
        page = HTML.parse(html_file_path)
        doc = page.getroot()
        cache = []
        for node in doc.iter():
            if node.tag not in ['script', 'link','style']:
                cache.append(node.text)
        onProgressChanged(30)
        res = translation.translate_sentences(cache, target_language, translation_model, delete_only)
        onProgressChanged(80)
        for node in doc.iter():
            if node.tag not in ['script', 'link','style']:
                final_text = res.pop(0)       
                node.text = final_text
        with open(output_file_path, 'wb') as file:
            file.write(HTML.tostring(page, pretty_print=True, method="html", encoding='utf-8'))
    except Exception as e:
        raise TrackError(e)


def translate_image(image_file_path: str, output_file_path: str, target_language: str='English', translation_model: str='google', delete_only: bool=False, onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")) -> None:    
    """
    Translates the text content within an image file to the specified target language.

    Args:
        image_file_path (str): Path to the image file to be translated.
        output_file_path (str): Path where the translated image file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): If True, only removes text without adding the translation. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.

    Returns:
        None: The translated image is saved to the specified output file path.
    """
    try:
        precision_required = False
        img = im.read(image_file_path)
        img_deleted = np.copy(img)
        segments = im.MODELS.get_segments(img, im.MODELS.GOOGLEOCR)
        onProgressChanged(30)
        print('++++++++++++')
        print(len(segments))
        if len(segments) > 0:
            locale = segments[0][-1]
            segments = segments[1:]
            lines = im.identify_sentences(segments)
            sentences = []
            if precision_required:
                for i, segment in enumerate(lines):
                    box = segment[1]
                    refined_sentence = im.MODELS.get_best_first_segment_text(im.crop_image(img, box, margin=-2), models=[im.MODELS.GOOGLEOCR], threshold=0.72, lang=locale)
                    sentences.append(refined_sentence)
            else:
                sentences = [line[0] for line in lines]
            onProgressChanged(40)
            translated_sentences = translation.translate_sentences(sentences, target_language, translation_model)
            onProgressChanged(70) 
            for i, segment in enumerate(lines):
                box = segment[1]
                img_deleted = im.remove_text_from_box(img_deleted, box)
            pil_img = im.cv_to_pil(img_deleted)       
            if not delete_only:
                for i, segment in enumerate(lines):
                    box = segment[1]
                    translated_text = translated_sentences[i]
                    if translated_text:
                        color = im.get_text_color(im.crop_image(img, box, margin=0))            
                        pil_img = im.add_text_in_box(pil_img, translated_text, box, color)
            im.save_pil(pil_img, output_file_path)
        else:
            shutil.copyfile(image_file_path, output_file_path)        
        onProgressChanged(80)        
    except Exception as e:
        raise TrackError(e)

def translate_document(
    input_file_path: str,
    output_file_path: str = '',
    target_language: str = 'English',
    translation_model: str = 'google',
    delete_only: bool = False,
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%"),
    editable: bool=False
) -> None:
    """
    Translates a document from an input file to a target language and saves the result to an output file.
    Optionally reports progress through a callback function.

    Args:
        input_file_path (str): Path to the input file containing the document to be translated.
        output_file_path (str): Path to save the translated document. Defaults to an empty string.
        target_language (str): The target language for translation. Defaults to 'English'.
        translation_model (str): The model to use for translation. Defaults to 'google'.
        delete_only (bool): Flag indicating if only deletion should be performed (not implemented in this example).
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
        editable (bool): wether to keep the result in an editable format (e.g. docx for pdf). Defaults to False.
    
    Returns:
        None
    """
    try:
        ext = os.path.splitext(input_file_path)[-1]    
        if not output_file_path:
            extra = '_translated'
            output_file_path = input_file_path.replace(f'{ext}', f'_{target_language}{extra}')
        
        if ext == '.xlsx':
            return translate_xlsx(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.pptx':
            return translate_pptx(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.pdf':
            return translate_pdf(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged, editable)
        if ext == '.docx':
            return translate_docx(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.xml':
            return translate_xml(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.html':
            return translate_html(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.txt':
            return translate_txt(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext in ['.png', '.jpg', '.jpeg', '.tiff', '.bmp', '.gif']:
            return translate_image(input_file_path, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        
        raise Exception(f'{ext} is not supported.')
    except Exception as e:
        raise TrackError(e)

