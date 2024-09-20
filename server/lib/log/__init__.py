from datetime import datetime
import queue, threading
import lib.utils as utils

# Verbose level to control the amount of logging ( if level is higher, nothing is logged)
MAX_VERBOSE_LEVEL = 10

log_queue = queue.Queue()



def log_worker():
    while True:
        try:
            record = log_queue.get()
            if record is None:  # Sentinel to shut down the thread
                break
            log(record.get('message',''), record.get('level', 0), record.get('truncate', True), record.get('is_debug', False))
        finally:
            log_queue.task_done()

log_thread = threading.Thread(target=log_worker)
log_thread.daemon = True  # thread will shut down with the program
log_thread.start()

def close():  
    global log_queue
    global log_thread    
    if log_thread.is_alive():
        log_queue.put(None)  # Send sentinel to stop the worker 
        log_queue.join()  # Wait for all tasks to be processed        
        log_thread.join()  # Ensure the thread is finished  
    print('logger properly closed.')      

def log(msg, level=0, truncate=True, is_debug=False):
    """
    Print a message to stdout and optionally to a log file.

    EXCEPTION SAFE. ON THE MAIN THREAD.

    Args:
        msg (str): The message to print.
        level (int, optional): Indentation level for the message. Defaults to 0.
        truncate (bool, optional): Whether to truncate the message to 200 characters. Defaults to True.
        is_debug (bool, optional): If True, only print to stdout. Defaults to False.
    """
    msg = str(msg)
    if level > MAX_VERBOSE_LEVEL:
        return

    indent = '    ' * level
    timestamp = utils.get_now()
    truncated_msg = msg[:200] + '..' if len(msg) > 200 and truncate else msg
    formatted_msg = f"{timestamp}: {indent}{truncated_msg}"

    # Print to stdout
    print(formatted_msg)

    # Log to file if not in debug mode
    if not is_debug:
        try:
            log_file_path = get_log_path()
            with open(log_file_path, 'a') as log_file:
                log_file.write(f'{formatted_msg}\n')
        except IOError:
            print(f'Cannot log to the file as the file path cannot be found: {log_file_path}')
        except Exception as e:
            print(f'Cannot log due to an unknown error: {e}')

def get_log_path(date=None):
    """
    Generate the path to the log file based on the date.

    Args:
        date (str, optional): Date in yyyy_mm_dd format. Defaults to today.

    Returns:
        str: The path to the log file.
    """
    if date is None:
        date = datetime.now().strftime("%Y_%m_%d")
    return utils.build_path(
        utils.get_root(), 'server', 'resources', 'files', 'logs', f'{date}.log'
    )


def queue_msg(msg, level=0, truncate=True, is_debug=False):
    """
    Print a message to stdout and optionally to a log file.

    EXCEPTION SAFE. BACKGROUND THREAD.

    Args:
        msg (str): The message to print.
        level (int, optional): Indentation level for the message. Defaults to 0.
        truncate (bool, optional): Whether to truncate the message to 100 characters. Defaults to True.
        is_debug (bool, optional): If True, only print to stdout. Defaults to False.
    """
    log_queue.put({'message':msg, 'level':level, 'truncate':truncate, 'is_debug':is_debug})

def info(msg, level=0, truncate=True):
    """
    Print a message to stdout and optionally to a log file.

    EXCEPTION SAFE. BACKGROUND THREAD.

    Args:
        msg (str): The message to print.
        level (int, optional): Indentation level for the message. Defaults to 0.
        truncate (bool, optional): Whether to truncate the message to 100 characters. Defaults to True.        
    """
    queue_msg(f'INFO: {msg}', level, truncate=truncate)


def error(msg, level=0):
    """
    Log an error message.

    EXCEPTION SAFE. BACKGROUND THREAD.

    Args:
        msg (str): The error message to log.
        level (int, optional): Indentation level for the message. Defaults to 0.
    """
    queue_msg(f'ERROR:\n{msg}', level, truncate=False)

def debug(msg, level=0):
    """
    Log a debug message to stdout.

    EXCEPTION SAFE. BACKGROUND THREAD.

    Args:
        msg (str): The debug message to log.
        level (int, optional): Indentation level for the message. Defaults to 0.
    """
    queue_msg(f'DEBUG: {msg}', level, truncate=False, is_debug=True)
 
def profile(msg, level=0):
    """
    Log a profile message to stdout.

    EXCEPTION SAFE. BACKGROUND THREAD.

    Args:
        msg (str): The debug message to log.
        level (int, optional): Indentation level for the message. Defaults to 0.
    """
    queue_msg(f'PROFILER: {msg}', level, truncate=False, is_debug=True)