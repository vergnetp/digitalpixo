import requests

def check_status(url:str='http://www.example.com/', timeout:int=1):
    """
    Check the connection to the website

    Args:
        url (str, optional): The site to target. Defaults to 'http://www.example.com/'.
        timeout (int, optional): The timeout, in seconds. Defaults to 1.

    Returns:
        str: Returns 'OK' if the connection works, or a string detailing if internet is down or if the website is down
    """    
    try:
        req = requests.head(url, timeout=timeout)        
        req.raise_for_status()
        return 'OK'
    except requests.HTTPError as e:
        return("Checking internet connection failed, status code {0}.".format(
        e.response.status_code))
    except requests.ConnectionError:
        return ("No internet connection available.")
