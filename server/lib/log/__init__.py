from datetime import datetime
import lib.utils as utils
VerboseLevel=10

def log(msg, level=0, isError=False, isDebug=False):
    """
    Print msg to stdout and to /server/resources/files/logs/yyyy_mm_dd.log (if isDebug is False)
    A timestamp is added to the messsage, which is indented based on level. 

    Args:
        msg (any): The message (casted to a string)
        level (int, optional): How many indents to add. Defaults to 0.
        isError (bool, optional): If False, only output the 100  first characters of msg. Defaults to False.
        isDebug (bool, optional): If False, also dump into a log file. Defaults to False.
    """
    msg = str(msg)
    if level > VerboseLevel:
        return
    indent = ''
    for i in range(0, level):
        indent = "    {0}".format(indent)
    now = datetime.now()
    time = now.strftime("%d/%m/%Y %H:%M:%S:%f")
    day = now.strftime("%Y_%m_%d")
    msg = "{0}: {1}{2}\n".format(time, indent, msg if isError else (msg[:100] + '..' if len(msg) > 100 else msg))
    print(msg)
    if not isDebug:
        try:
            log_file = utils.build_path(utils.get_repo(), 'server', 'resources', 'files', 'logs', '{0}.log'.format(day))
            with open(log_file, 'a') as f:
                f.write(msg)
        except:
            pass

def logError(msg, level=0):
    """
    Print msg to stdout and to /server/resources/files/logs/yyyy_mm_dd.log
    A timestamp is added to the messsage, which is indented based on level.  

    Args:
        msg (any): The message (casted to a string)
        level (int, optional): How many indents to add. Defaults to 0.       
    """
    return log('\n' + str(msg), level, isError=True)

def debug(msg, level=0):
    """
    Print msg to stdout
    A timestamp is added to the messsage, which is indented based on level.  

    Args:
        msg (any): The message (casted to a string)
        level (int, optional): How many indents to add. Defaults to 0.       
    """
    log('DEBUG: {0}'.format(msg), level=level, isError=True, isDebug=True)
