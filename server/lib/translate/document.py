import os
import platform
import subprocess
import shutil
import threading
from io import BytesIO
from typing import Callable, Union
import numpy as np
import lib.image as im
import lib.translate as translation
import lib.utils as utils
import lib.encrypt
from lib.errors import TrackError
import xml.etree.ElementTree as ET # xml
import lxml.html as HTML # html
import pdf2docx # pdf
from docx import Document # docx
import zipfile # pptx
from openpyxl import load_workbook # xlsx

lock = threading.Lock()
TEXT_TO_IGNORE = {'\t', '\n', '•'} # no need to translate those characters, keeep as is

#### UTITLITIES #####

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
            r'C:\Program Files\LibreOffice\program\soffice.exe',
            r'C:\Program Files (x86)\LibreOffice\program\soffice.exe'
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


def prep_data(data: Union[str, bytes]) -> Union[str, BytesIO]:
    """
    Prepare data for processing. Return the input string as is,
    or a file-like BytesIO object if the input is bytes.
    
    Args:
        data (str | bytes): File path as a string or binary content as bytes.

    Returns:
        Union[str, BytesIO]: File path or a file-like object.

    Raises:
        TypeError: If the input data is neither a string nor bytes.
    """
    if isinstance(data, str):
        return data
    elif isinstance(data, bytes):
        return BytesIO(data)
    else:
        raise TypeError("Unsupported type for data. Must be str or bytes.")


def convert_pdf_to_docx(data: Union[str, bytes], output_file_path: str = None) -> bytes:
    """
    Convert a PDF file into a DOCX file.

    Args:
        data (str | bytes): Path to the PDF document or binary PDF content.
        output_file_path (str, optional): Path to save the DOCX file.

    Returns:
        bytes: The DOCX file content as bytes.

    Raises:
        TrackError: If an error occurs during the conversion.
    """
    try:
        if isinstance(data, str):
            cv = pdf2docx.Converter(pdf_file=data)
        elif isinstance(data, bytes):
            cv = pdf2docx.Converter(stream=BytesIO(data))
        with BytesIO() as output:
            if output_file_path:
                cv.convert(output_file_path, start=0, end=None)
            cv.convert(output, start=0, end=None)
            return output.getvalue()
    except Exception as e:
        raise TrackError(e)
    finally:
        if 'cv' in locals():
            cv.close()


def convert_to_pdf(data: Union[str, bytes], output_file_path: str = None) -> bytes:
    """
    Convert a DOCX, PPTX, or XLSX file into a PDF file using LibreOffice.

    Args:
        data (Union[str, bytes]): The file content as a path or bytes.
        output_file_path (str): The optional path where the converted PDF will be saved.

    Returns:
        bytes: The binary content of the converted PDF file.

    Raises:
        TrackError: If the conversion fails or the expected file is not found.
    """
    try:
        # Determine LibreOffice executable path
        libreoffice_exec = get_libreoffice_path()
        if not libreoffice_exec:
            raise Exception("LibreOffice executable not found. Please install LibreOffice.")

        # Save data to a temporary file
        input_file = lib.encrypt.save_temp(data)  

        if not os.path.exists(input_file):
            raise Exception(f'The file to convert to pdf does not exist: {input_file}')

        # Define output directory
        output_dir = os.path.dirname(input_file)
        pdf_file = os.path.join(output_dir, f"{os.path.splitext(os.path.basename(input_file))[0]}.pdf")

        # Build LibreOffice conversion command
        command = [
            libreoffice_exec,
            '--headless',
            '--convert-to', 'pdf:writer_pdf_Export',
            '--outdir', output_dir,
            input_file
        ]        
      
        # Run the conversion command
        lock.acquire()
        result=subprocess.run(command, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        lock.release()
     
        # Check for successful output
        if not os.path.exists(pdf_file):
            raise Exception(f"PDF conversion failed. Expected file not found: {pdf_file}")
     
        # Read the resulting PDF
        with open(pdf_file, 'rb') as f:
            final_content = f.read()
        
        # Save to the specified output file path
        if output_file_path:
            with open(output_file_path, 'wb') as f:
                f.write(final_content)
        
        return final_content

    except subprocess.CalledProcessError as e:
        print("Error output:", e.stderr.decode())        
        print("stdout:", result.stdout.decode())
        print("stderr:", result.stderr.decode())
        raise TrackError(Exception(f"Error converting file to PDF: {input_file}: {e}"))
    except Exception as e:
        raise TrackError(e)
    finally:        
        # Securely delete temporary files
        if 'input_file' in locals() and input_file:
            lib.encrypt.delete_file_securely(input_file)
        if 'pdf_file' in locals() and pdf_file and os.path.exists(pdf_file):
            lib.encrypt.delete_file_securely(pdf_file)


#### DOCUEMENT TRANSLATIONS #####

def translate_pdf(
    data: Union[str, bytes],
    output_file_path: str = None,
    target_language: str = 'English',
    translation_model: str = 'google',
    delete_only: bool = False,
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%"),
    editable: bool = False
) -> bytes:
    """
    Translates the content of a PDF file to the specified target language.

    Args:
        data (Union[str, bytes]): Path to the PDF file or binary content.
        output_file_path (str): Optional path to save the translated file.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback for progress updates (percentage).
        editable (bool): Whether to keep the result in an editable format (e.g., DOCX for PDF). Defaults to False.

    Returns:
        bytes: The translated file content as bytes.
    """
    try:
        # Convert the PDF to DOCX
        docx_data = convert_pdf_to_docx(data)
        onProgressChanged(20)

        # Translate the DOCX content
        translated_docx_data = translate_docx(
            docx_data,
            target_language=target_language,
            translation_model=translation_model,
            delete_only=delete_only
        )
        onProgressChanged(70)

        if editable:
            # Return DOCX content if editable format is requested
            if output_file_path:
                output_file_path = output_file_path.replace('.pdf', '.docx')
                with open(output_file_path, 'wb') as f:
                    f.write(translated_docx_data)
            onProgressChanged(80)
            return translated_docx_data
        else:            
            pdf_content = convert_to_pdf(translated_docx_data, output_file_path)
            onProgressChanged(80)
            return pdf_content

    except Exception as e:
        raise TrackError(f"Error during PDF translation: {e}")


def translate_docx(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> bytes:
    """
    Translates the content of a DOCX file to the specified target language.

    Args:
        data (str | bytes): DOCX file data (file path or binary).
        output_file_path (str): Optional path where the translated DOCX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated DOCX file is saved to the specified output file path (if specified) and returned as bytes.
    """
    def _docx_find_segments(doc_obj, cache=None) -> None:
        """
        Extracts text segments from paragraphs and tables in a DOCX document object.

        Args:
            doc_obj: The DOCX document or cell object to extract text from.
            cache (list): List to store extracted text segments.

        Raises:
            TrackError: If an error occurs during text extraction.
        """
        if cache is None:
            cache = []

        try:
            # Extract text from paragraphs
            for paragraph in doc_obj.paragraphs:
                for run in paragraph.runs:
                    text = run.text.strip()
                    if text and text not in TEXT_TO_IGNORE:
                        cache.append(text)

            # Recursively extract text from table cells
            for table in doc_obj.tables:
                for row in table.rows:
                    for cell in row.cells:
                        _docx_find_segments(cell, cache)

        except Exception as e:
            raise TrackError(e)

    def _docx_replace_segments(doc_obj, cache=None, delete_only: bool = False) -> None:
        """
        Replaces or deletes text segments in paragraphs and tables in a DOCX document object.

        Args:
            doc_obj: The DOCX document or cell object to replace text in.
            cache (list): List of translated text segments to replace the original text.
            delete_only (bool): If True, deletes text without replacing it.

        Raises:
            TrackError: If an error occurs during text replacement.
        """
        if cache is None:
            cache = []

        try:
            # Replace or delete text in paragraphs
            for paragraph in doc_obj.paragraphs:
                for run in paragraph.runs:
                    if run.text.strip() and run.text not in TEXT_TO_IGNORE:
                        if delete_only:
                            run.text = ''
                        elif cache:
                            run.text = cache.pop(0)

            # Recursively replace text in table cells
            for table in doc_obj.tables:
                for row in table.rows:
                    for cell in row.cells:
                        _docx_replace_segments(cell, cache, delete_only)

        except Exception as e:
            raise TrackError(e)
    
    try:
        prepared_data = prep_data(data)
        doc = Document(prepared_data)

        # Cache for text segments
        text_segments = []
        _docx_find_segments(doc, text_segments)

        # Determine separator based on target language
        separator = '' if 'Chinese' in target_language else ' '
        context = separator.join(text_segments)

        onProgressChanged(40)

        # Translate text segments
        translated_segments = translation.translate_sentences(
            text_segments, target_language, translation_model, delete_only, context
        )
        onProgressChanged(80)

        # Replace or delete text segments in DOCX
        _docx_replace_segments(doc, translated_segments, delete_only)
        
        # Save translated document
        if output_file_path:
            doc.save(output_file_path)

        with BytesIO() as output:
            doc.save(output)
            return output.getvalue()
        
    except Exception as e:
        raise TrackError(e)


def translate_pptx(
    data: Union[str, bytes],
    output_file_path: str = None,
    target_language: str = 'English',
    translation_model: str = 'google',
    delete_only: bool = False,
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> bytes:
    """
    Translates the content of a PPTX file to the specified target language.

    Args:
        data (Union[str, bytes]): Path to the PPTX file or binary content.
        output_file_path (str): Optional path to save the translated PPTX file.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback for progress updates (percentage). Defaults to printing progress.

    Returns:
        bytes: The translated PPTX file content as bytes.
    """
    try:
        prepared_data = prep_data(data)        
        output_stream = BytesIO()
        with zipfile.ZipFile(prepared_data, 'r') as pptx:
            with zipfile.ZipFile(output_stream, 'w', compression=zipfile.ZIP_DEFLATED) as new_pptx:
                total_files = len([file_name for file_name in pptx.namelist() if file_name.endswith('.xml')])
                processed_files = 0

                for file_name in pptx.namelist():
                    with pptx.open(file_name) as file_data:   
                        # Process XML files (slides, notes, etc.)
                        if file_name.endswith('.xml'):
                            file_content = file_data.read()
                            # Translate or delete text content
                            translated_content = translate_xml(
                                file_content,
                                target_language=target_language,
                                translation_model=translation_model,
                                delete_only=delete_only,
                                onProgressChanged= lambda x: None
                            )
                            new_pptx.writestr(file_name, translated_content)
                             # Update progress
                            processed_files += 1
                            progress = int((processed_files / total_files) * 80)
                            if ((processed_files / total_files)>0.5):
                                onProgressChanged(45)
                            #onProgressChanged(progress)
                        else:
                            # For non-XML files, copy as is
                            new_pptx.writestr(file_name, pptx.read(file_name))
                       
                        

        # Return the final translated PPTX file as bytes
        output_stream.seek(0)
        result = output_stream.getvalue()

        onProgressChanged(80)

        # Optionally save to file
        if output_file_path:
            with open(output_file_path, 'wb') as f:
                f.write(result)

        return result

    except Exception as e:
        raise TrackError(f"Error during PPTX translation: {e}")


def translate_xlsx(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> None:
    """
    Translates the content of an XLSX file to the specified target language.

    Args:
        data (str | bytes): XLSX file data (file path or binary).
        output_file_path (str): Optional path where the translated XLSX file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated XLSX file is saved to the specified output file path (if specified) and returned as bytes.
    """
    try:
        prepared_data = prep_data(data)
        wb = load_workbook(prepared_data, read_only=False, keep_vba=True, keep_links=True, rich_text=True)

        onProgressChanged(20)

        # Cache for cell and comment text
        text_cache = []
        
        # Extract text content from cells and comments
        for sheet in wb.sheetnames:
            ws = wb[sheet]
            for row in ws.iter_rows():
                for cell in row:
                    if isinstance(cell.value, str):
                        text_cache.append(cell.value)
                    if cell.comment:
                        text_cache.append(cell.comment.text)

        onProgressChanged(30)

        # Translate or delete text
        translated_texts = translation.translate_sentences(text_cache, target_language, translation_model, delete_only)
        onProgressChanged(70)

        # Replace text in cells and comments
        for sheet in wb.sheetnames:
            ws = wb[sheet]
            for row in ws.iter_rows():
                for cell in row:
                    if isinstance(cell.value, str):
                        cell.value = '' if delete_only else translated_texts.pop(0)
                    if cell.comment:
                        cell.comment.text = '' if delete_only else translated_texts.pop(0)
        
        onProgressChanged(80)

        # Save the translated workbook
        if output_file_path:
            wb.save(output_file_path)

        with BytesIO() as output:
            wb.save(output)
            return output.getvalue()

    except Exception as e:
        raise TrackError(e)


def translate_txt(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> bytes:
    """
    Translates the content of a TXT file to the specified target language.

    Args:
        data (str | bytes): TXT file data (file path or binary).
        output_file_path (str): Optional path where the translated TXT file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated content is saved to the specified output file path (if specified) and returned as utf8 encoded bytes.
    """
    try:
        # Read the content based on input type
        if isinstance(data, str):
            with open(data, 'r', encoding="utf8") as f:
                original_content = f.read()
        elif isinstance(data, bytes):
            original_content = data.decode('utf8')
        else:
            raise TypeError("Unsupported type for txt_data")

        # Determine final content based on delete_only flag
        if delete_only:
            final_content = ''
        else:
            final_content = translation.translate_text(str(original_content), target_language, logLevel=100, model=translation_model)
        
        onProgressChanged(80)
        
        # Write the translated content to output file
        if output_file_path:
            with open(output_file_path, 'w', encoding="utf8") as f:
                f.write(final_content)
        
        return final_content.encode('utf-8')

    except Exception as e:
        raise TrackError(e)


def translate_xml(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> bytes:
    """
    Translates the content of an XML file to the specified target language.

    Args:
        data (str | bytes): XML file data (file path or binary).
        output_file_path (str): Optional path where the translated XML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated XML file is saved to the specified output file path (if specified) and returned as utf8 encoded bytes.
    """
    try:
        prepared_data = prep_data(data)
        tree = ET.parse(prepared_data)
        

        root = tree.getroot()
        text_cache = []

        # Collect text nodes for translation
        for node in root.iter():
            if node.text:
                text_cache.append(node.text)

        onProgressChanged(30)

        # Translate or delete the text content
        translated_texts = translation.translate_sentences(text_cache, target_language, translation_model, delete_only)
        onProgressChanged(80)

        # Replace original text with translated text
        for node in root.iter():
            if node.text:
                node.text = translated_texts.pop(0) if not delete_only else ''

        # Write the translated XML to the output file
        if output_file_path:
            tree.write(output_file_path, encoding="utf-8", xml_declaration=True)

        return ET.tostring(tree.getroot(), encoding="utf-8", method="xml")
    
    except Exception as e:
        raise TrackError(e)


def translate_html(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> bytes:
    """
    Translates the content of an HTML file to the specified target language.

    Args:
        data (str | bytes): HTML data or binary.
        output_file_path (str): Optional path where the translated HTML file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): Whether to delete the original text or translate it. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated HTML file is saved to the specified output file path (if specified) and returned as utf8 encoded bytes.
    """
    try:
        prepared_data = prep_data(data)   
        page = HTML.parse(prepared_data)

        doc = page.getroot()
        text_cache = []

        # Extract text content for translation, skipping certain tags
        for node in doc.iter():
            if node.tag not in {'script', 'link', 'style'} and node.text:
                text_cache.append(node.text)
        
        onProgressChanged(30)

        # Translate the extracted text
        translated_texts = translation.translate_sentences(text_cache, target_language, translation_model, delete_only)
        onProgressChanged(80)

        # Apply translations or delete text based on delete_only
        for node in doc.iter():
            if node.tag not in {'script', 'link', 'style'} and node.text:
                node.text = translated_texts.pop(0) if not delete_only else ''
        
        output = HTML.tostring(page, pretty_print=True, method="html", encoding='utf-8')

        # Save the translated HTML
        if output_file_path:
            with open(output_file_path, 'wb') as file:
                file.write(output)

        return output
    
    except Exception as e:
        raise TrackError(e)


def translate_image(
    data: Union[str, bytes], 
    output_file_path: str = None, 
    target_language: str = 'English', 
    translation_model: str = 'google', 
    delete_only: bool = False, 
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%")
) -> None:
    """
    Translates the text content within an image file to the specified target language.

    Args:
        data (str | bytes): Image data (file path or binary).
        output_file_path (str): Optional path where the translated image file will be saved.
        target_language (str): Language to translate the content into. Defaults to 'English'.
        translation_model (str): Translation model to use ('google' or 'deepl'). Defaults to 'google'.
        delete_only (bool): If True, only removes text without adding the translation. Defaults to False.
        onProgressChanged (Callable[[int], None]): Callback function for progress updates (percentage).

    Returns:
        bytes: The translated image is saved to the specified output file path (if specified) and returned as PNG encoded bytes (or the initial bytes if no text in the picture)
    """
    try:
        precision_required = False

        # Load the image based on the type of input 
        img = im.read(data)

        # Copy the image for modification
        img_deleted = np.copy(img)
        
        # Get text segments for translation
        segments = im.MODELS.get_segments(img, im.MODELS.GOOGLEOCR)
        onProgressChanged(30)

        if segments:
            locale = segments[0][-1]
            segments = segments[1:]
            lines = im.identify_sentences(segments)
            # Extract sentences
            sentences = []
            if precision_required:
                for i, segment in enumerate(lines):
                    box = segment[1]
                    refined_sentence = im.MODELS.get_best_first_segment_text(im.crop_image(img, box, margin=-2), models=[im.MODELS.GOOGLEOCR], threshold=0.72, lang=locale)
                    sentences.append(refined_sentence)
            else:
                sentences = [line[0] for line in lines]
            
            # Translate sentences
            onProgressChanged(40)
            translated_sentences = translation.translate_sentences(sentences, target_language, translation_model)
            onProgressChanged(70)

            # Remove text from image
            for i, segment in enumerate(lines):
                box = segment[1]
                img_deleted = im.remove_text_from_box(img_deleted, box)
            pil_img = im.cv_to_pil(img_deleted)

            # Add translated text if delete_only is False
            if not delete_only:
                for i, segment in enumerate(lines):
                    box = segment[1]
                    translated_text = translated_sentences[i]
                    if translated_text:
                        color = im.get_text_color(im.crop_image(img, box))
                        pil_img = im.add_text_in_box(pil_img, translated_text, box, color)
            
            # Save the final image
            if output_file_path:
                im.save_pil(pil_img, output_file_path)

            onProgressChanged(80)
            return im.pil_image_to_bytes(pil_img, "PNG")
        
        else:
            # Copy the image if no segments found            
            if isinstance(data, str):
                if output_file_path:
                    shutil.copyfile(data, output_file_path)
                onProgressChanged(80)
                with open(data, 'rb') as f:
                    return f.read()
            else:
                if output_file_path:
                    with open(output_file_path, 'wb') as out_file:
                        out_file.write(data)
                onProgressChanged(80)
                return data        
        
    except Exception as e:
        raise TrackError(e)


#### ENTRY POINT #####

def translate_document(
    data: Union[str, bytes],
    output_file_path: str = None,
    target_language: str = 'English',
    translation_model: str = 'google',
    delete_only: bool = False,
    onProgressChanged: Callable[[int], None] = lambda x: print(f"Progress: {x}%"),
    editable: bool = False,
    ext: str = '.pdf'
) -> bytes:
    """
    Translates a document from an input file to a target language and saves the result to an output file.
    Optionally reports progress through a callback function.

    Args:
        data (str | bytes): Document data (file path or binary).
        output_file_path (str): Optional path to save the translated document.
        target_language (str): The target language for translation. Defaults to 'English'.
        translation_model (str): The model to use for translation. Defaults to 'google'.
        delete_only (bool): Flag indicating if only deletion should be performed (not implemented in this example).
        onProgressChanged (Callable[[int], None]): Callback function to be called with progress updates (percentage). Defaults to a lambda that prints progress.
        editable (bool): wether to keep the result in an editable format (e.g. docx for pdf). Defaults to False.
        ext (str): the doucument extension, one of '.xlsx', '.pptx', '.pdf', '.docx', '.xml', '.html', '.txt', '.png', '.jpg', '.jpeg', '.tiff', '.bmp', '.gif'
    Returns:
        bytes: The translated document is saved to the specified output file path (if specified) and returned as bytes
    """
    try:        
        if ext == '.xlsx':
            return translate_xlsx(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.pptx':
            return translate_pptx(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.pdf':
            return translate_pdf(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged, editable)
        if ext == '.docx':
            return translate_docx(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.xml':
            return translate_xml(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.html':
            return translate_html(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext == '.txt':
            return translate_txt(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        if ext in ['.png', '.jpg', '.jpeg', '.tiff', '.bmp', '.gif']:
            return translate_image(data, output_file_path, target_language, translation_model, delete_only, onProgressChanged)
        
        raise Exception(f'{ext} is not supported.')
    except Exception as e:
        raise TrackError(e)
