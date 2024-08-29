import shutil, os, glob
import lib.utils.path as pth

def save_temp_file(binary_file, file_name:str):
    """
    Save a binary file into the resources/temp folder and return the full path to it
    
    Args:
        binary_file (bytes): A binary file
        file_name (str): The name of the file e.g. 'mydoc.pdf'
    """    
    temp_folder = pth.get_temp_folder()    
    input_path = pth.build_path(temp_folder, file_name)
    binary_file.seek(0)
    content = binary_file.read()
    with open(input_path, 'w+b') as f:
        f.write(content)
    print(f'File written to {input_path}')
    return input_path

def get_temp_file(file_name:str):
    """
    Returns the binary file from the resources/folder, or None if not found

    Args:
        file_name (str): The name of the file e.g. 'mydoc.pdf'

    Returns:
        bytes: The file opened with open(path, 'rb')
    """    
    temp_folder = pth.get_temp_folder()    
    input_path = pth.build_path(temp_folder, file_name)
    if not os.path.exists(input_path):
        return None
    f = open(input_path, 'r+b')
    return f

def get_temp_file_by_id(doc_id: str):
    """
    Try and return the full path to resources/temp/{doc_id}.*
    Return None if not found
    """
    pattern = pth.build_path(pth.get_temp_folder(), f'{doc_id}.*')
    matches = glob.glob(pattern)
    if len(matches) == 0:
        return None
    return matches[0]

def delete_temp_files_by_id(doc_id: str):
    """
    Delete all files matching resources/temp/{doc_id}*.*
    Exception safe (silently fails)
    """ 
    try: 
        pattern = pth.build_path(pth.get_temp_folder(), f'{doc_id}*.*')
        matches = glob.glob(pattern)
        for match in matches:
            os.remove(match)
    except:
        pass