import shutil
import os
import glob
import threading
import mimetypes
from lib.utils import path as pth
from lib.errors import TrackError
import shutil
import os
import time

def get_mime_type(file_path: str) -> str:
    """
    Determine the MIME type of a file based on its extension.

    This function updates the MIME type registry to include specific types for 
    Microsoft Office documents and then uses this registry to guess the MIME type 
    of the provided file path.

    Args:
        file_path (str): The path to the file for which to determine the MIME type.

    Returns:
        str: The MIME type of the file, or None if it cannot be determined.
    """
    try:
        mimetypes.add_type('application/vnd.openxmlformats-officedocument.wordprocessingml.document', '.docx') 
        mimetypes.add_type('application/vnd.openxmlformats-officedocument.presentationml.presentation', '.pptx')
        mimetypes.add_type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.xlsx')
        media_type, _ = mimetypes.guess_type(file_path)
        return media_type
    except Exception as e:
        raise TrackError(e)
    

def safe_remove_directory(dir_path):
    """
    Ensure all files are closed before attempting to remove the directory
    """
    try:
        time.sleep(1)  # Give a small delay
        shutil.rmtree(dir_path)  # Forcefully remove directory and all its contents
    except Exception as e:
        print(f"Error removing directory {dir_path}: {e}")

def save_temp_file(binary_content: bytes, file_name: str) -> str:
    """
    Save a binary content into the resources/temp folder and return the full path to it.

    Args:
        binary_content (bytes): The binary content to be saved.
        file_name (str): The name of the file (e.g., 'mydoc.pdf').

    Returns:
        str: The full path to the saved file.
    """
    try:
        temp_folder = pth.get_temp_folder()    
        input_path = pth.build_path(temp_folder, file_name)  
        with open(input_path, 'wb') as f:
            f.write(binary_content)    
        return input_path
    except Exception as e:
        raise TrackError(e)

def get_temp_file(file_name: str):
    """
    Retrieve a binary file from the resources/temp folder.

    Args:
        file_name (str): The name of the file (e.g., 'mydoc.pdf').

    Returns:
        file object: The binary file opened in read mode, or None if not found.
    """
    try:
        temp_folder = pth.get_temp_folder()
        input_path = pth.build_path(temp_folder, file_name)
        if not os.path.exists(input_path):
            return None
        return open(input_path, 'rb')
    except Exception as e:
        raise TrackError(e)

def get_temp_file_by_id(doc_id: str) -> str:
    """
    Retrieve the full path of a file in the resources/temp folder by its document ID.

    Args:
        doc_id (str): The document ID.

    Returns:
        str: The full path to the matched file, or None if not found.
    """
    try:
        pattern = pth.build_path(pth.get_temp_folder(), f'{doc_id}.*')
        matches = glob.glob(pattern)
        return matches[0] if matches else None
    except Exception as e:
        raise TrackError(e)

def delete_temp_files_by_id(doc_id: str) -> None:
    """
    Delete all files in the resources/temp folder matching the document ID.

    Args:
        doc_id (str): The document ID.

    Returns:
        None
    """
    try:
        pattern = pth.build_path(pth.get_temp_folder(), f'{doc_id}*.*')
        matches = glob.glob(pattern)
        for match in matches:
            try:
                os.remove(match)
            except OSError as e:
                print(f"Failed to delete {match}: {e}")
    except Exception as e:
        raise TrackError(e)

def launch_files_cleaning(doc_id: str):
    """
    Spawn a thread that will delete all files matching resources/temp/{doc_id}*.*
    
    Args:
        doc_id (str): The document id
    """    
    def _delete(document_id):
        delete_temp_files_by_id(document_id)
    thread = threading.Thread(target=_delete, args=[doc_id])
    thread.start()
