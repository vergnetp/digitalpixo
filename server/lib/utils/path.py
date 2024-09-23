import os
from lib.errors import TrackError

def get_file_parent_folder(file):
    """
    Returns the path to the file (filename excluded)

    Args:
        file (str): please pass __file__ to get the file holding the call to this function
    """    
    return os.path.dirname(os.path.realpath(file))

def get_current_directory():
    """
    Returns the path to the current working directory
    """    
    return os.getcwd()

def build_path(*args):
    """
    Concatenate all the arguments by separating them with os specific path separator
    """    
    path = os.path.join(*args)
    return path

def build_relative_path(*args):
    """
    Concatenate the current working directory folder with all the arguments, separating them with os specific path separator
    """    
    path = build_path(get_current_directory(), *args)
    return path

def get_parent_folder(path):
    """
    Returns the path of the parent folder of path
    e.g. root/temp for root/temp/images or root/temp/file.txt

    Args:
        path (str): The path to work on
    """    
    return os.path.dirname(path)

def get_levels_up(path, nb_levels=1):
    """
    Returns the path of the nb_levels th parent folder of path
    e.g. root/temp for root/temp/foo/images or root/temp/foo/file.txt and nb_levels=2

    Args:
        path (str): The path to work on
        nb_levels (int, optional): The number of level up from path. Defaults to 1.
    """    
    res = path
    for _ in range(nb_levels):
        res = get_parent_folder(res)
    return res

def get_root():
    """
    Returns the path to the root folder (which contains config, server, website..)
    """    
    repo_path = get_levels_up(get_file_parent_folder(__file__), 3)
    return repo_path

def get_resources_folder():
    """
    Returns the path to the resources folder
    """
    root = get_root()
    resources = build_path(root, 'server', 'resources')
    return resources

def get_temp_folder():
    """
    Returns the path to the resources/temp folder
    """
    resources = get_resources_folder()
    temp = build_path(resources, 'files', 'temp')
    if not os.path.exists(temp):
        os.mkdir(temp)
    return temp

def get_config_folder():
    """
    Returns the path to the config folder
    """
    root = get_root()
    resources = build_path(root, 'config')
    return resources   

def get_file_extension(file_path_or_name: str) -> str:
    """
    Return the extension of the file, e.g. 'pdf'

    Args:
        file_path_or_name (str): The file name of entire file path, e.g. 'root/temp/memoires.pdf'
    """   
    try: 
        ext = file_path_or_name.rsplit('.', 1)[-1]
        return ext 
    except Exception as e:
        raise TrackError(e)