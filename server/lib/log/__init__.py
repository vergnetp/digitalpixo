from datetime import datetime
import lib.utils as utils

# Verbose level to control the amount of logging
VERBOSE_LEVEL = 10

def info(msg, level=0, truncate=True, is_debug=False):
    """
    Print a message to stdout and optionally to a log file.

    EXCEPTION SAFE.

    Args:
        msg (str): The message to print.
        level (int, optional): Indentation level for the message. Defaults to 0.
        truncate (bool, optional): Whether to truncate the message to 100 characters. Defaults to True.
        is_debug (bool, optional): If True, only print to stdout. Defaults to False.
    """
    msg = str(msg)
    if level > VERBOSE_LEVEL:
        return

    indent = '    ' * level
    timestamp = utils.get_now()
    truncated_msg = msg[:100] + '..' if len(msg) > 100 and truncate else msg
    formatted_msg = f"{timestamp}: {indent}{truncated_msg}\n"

    # Print to stdout
    print(formatted_msg)

    # Log to file if not in debug mode
    if not is_debug:
        try:
            log_file_path = get_log_path()
            with open(log_file_path, 'a') as log_file:
                log_file.write(formatted_msg)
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

def error(msg, level=0):
    """
    Log an error message.

    EXCEPTION SAFE.

    Args:
        msg (str): The error message to log.
        level (int, optional): Indentation level for the message. Defaults to 0.
    """
    return info(f'\n{msg}', level, truncate=False)

def debug(msg, level=0):
    """
    Log a debug message to stdout.

    EXCEPTION SAFE.

    Args:
        msg (str): The debug message to log.
        level (int, optional): Indentation level for the message. Defaults to 0.
    """
    info(f'DEBUG: {msg}', level, truncate=False, is_debug=True)
