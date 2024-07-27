import os

def get_file_parent_folder(file):
    """
    Returns the path to the file (filename excluded)

    Args:
        file (str): please pass __file__ to get the file holding the call to this function
    """    
    return os.path.dirname(os.path.realpath(file))

def get_repo():
    """
    Returns the path to the repo folder (which contains config, server, website..)
    
    Assumptions:
        * This path.py file is 3 levels down (in repo/server/lib/utils)
    """    
    repo_path = get_levels_up(get_file_parent_folder(__file__), 3)
    return repo_path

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
    return os.path.dirname(path)

def get_levels_up(path, nb_levels=1):
    res = path
    for _ in range(nb_levels):
        res = get_parent_folder(res)
    return res
