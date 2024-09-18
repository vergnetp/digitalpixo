import app.config as config
import lib.log as logger
import lib.email as emailer
from lib.errors import Error

def log_error(error: Exception, subject='CRITICAL ERROR'):
    """
    Log the error.
    If the error has the critical flag set to True, it also send an email to Support for urgent attention

    EXCEPTION SAFE

    Args:
        error (Exception): The Exception (or Error) to log
        subject (str, optional): The subject of the email sent to Support. Defaults to 'CRITICAL ERROR'.
    """ 
    logger.error(str(error))   
    if type(error) == type(Error()) and error.critical is True:
        try:
            emailer.send_email(subject, str(error), config.get_support_emails())
        except Exception as err:            
            logger.error('Cannot send email to support due to: {0}'.format(str(err)))
            
