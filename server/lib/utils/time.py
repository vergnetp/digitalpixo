from datetime import datetime
from lib.errors import TrackError

def get_current_date() -> tuple:
    """
    Returns the current day, month, and year as a tuple.

    Returns:
        tuple: A tuple containing (day, month, year) as integers.

    Example Usage:
        day, month, year = get_current_date()
    """
    today = datetime.today()
    return today.day, today.month, today.year

def get_now(format: str = "%d/%m/%Y %H:%M:%S:%f") -> str:
    """
    Returns the current date and time as a formatted string.

    The function uses the `datetime.datetime.now()` method to get the current date and time,
    and formats it according to the `strftime` format specified by the `format` parameter.

    Args:
        format (str): A format string that specifies the output format of the date and time.
                      The default format is "%d/%m/%Y %H:%M:%S:%f".

    Format Specifiers:
        - %d: Day of the month as a zero-padded decimal number (01, 02, ..., 31).
        - %m: Month as a zero-padded decimal number (01, 02, ..., 12).
        - %Y: Year with century as a decimal number (e.g., 2024).
        - %H: Hour (24-hour clock) as a zero-padded decimal number (00, 01, ..., 23).
        - %I: Hour (12-hour clock) as a zero-padded decimal number (01, 02, ..., 12).
        - %p: AM or PM.
        - %M: Minute as a zero-padded decimal number (00, 01, ..., 59).
        - %S: Second as a zero-padded decimal number (00, 01, ..., 59).
        - %f: Microsecond as a decimal number, zero-padded to 6 digits (000000, 000001, ..., 999999).
        - %A: Weekday name (Sunday, Monday, ..., Saturday).
        - %a: Abbreviated weekday name (Sun, Mon, ..., Sat).
        - %B: Month name (January, February, ..., December).
        - %b: Abbreviated month name (Jan, Feb, ..., Dec).
        - %Z: Time zone name.
        - %z: UTC offset in the form ±HHMM[SS] (e.g., +0000, -0430).

    Returns:
        str: The current date and time formatted according to the `format` parameter.

    Example Usage:
        - get_now() -> "01/09/2024 15:30:45:123456"
        - get_now("%Y-%m-%d %H:%M:%S") -> "2024-09-01 15:30:45"
        - get_now("%A, %d %B %Y") -> "Sunday, 01 September 2024"
    """
    try:
        return datetime.now().strftime(format)
    except Exception as e:
        raise TrackError(e)

def timestamp_to_string(timestamp, format: str = "%d/%m/%Y %H:%M:%S:%f") -> str:
    """
    Converts a timestamp to a formatted string.

    Args:
        timestamp (int/float/str): The timestamp to format (e.g., '1672531199'). The timestamp should be a valid Unix timestamp.
        format (str): A format string that specifies the output format of the date and time.
                      The default format is "%d/%m/%Y %H:%M:%S:%f".
                      
    Format Specifiers:
        - See `datetime.strftime()` for the full list of format specifiers.

    Returns:
        str: The date and time formatted according to the `format` parameter.

    Example Usage:
        - timestamp_to_string(1672531199) -> "31/12/2022 23:59:59:000000"
        - timestamp_to_string(1672531199, "%Y-%m-%d %H:%M:%S") -> "2023-01-01 00:00:00"
        - timestamp_to_string(1672531199, "%A, %d %B %Y") -> "Sunday, 01 January 2023"
    """
    try:
        # Ensure timestamp is a float or int for fromtimestamp
        dt = datetime.fromtimestamp(float(timestamp))
        return dt.strftime(format)
    except Exception as e:
        raise TrackError(e)

def string_to_timestamp(formatted_timestamp, format: str = "%d/%m/%Y %H:%M:%S:%f") -> float:
    """
    Converts a formatted string to a Unix timestamp (float).

    Args:
        formatted_timestamp (str): The formatted date/time string (e.g., "01/01/2023 12:00:00:000000").
        format (str): The format string that specifies the input format of the date and time.
                      The default format is "%d/%m/%Y %H:%M:%S:%f".
                      
    Format Specifiers:
        - See `datetime.strptime()` for the full list of format specifiers.

    Returns:
        float: The Unix timestamp corresponding to the formatted date/time.

    Example Usage:
        - string_to_timestamp("01/01/2023 00:00:00:000000") -> 1672531199.0
        - string_to_timestamp("2023-01-01 12:00:00", "%Y-%m-%d %H:%M:%S") -> 1672555200.0
        - string_to_timestamp("Sunday, 01 January 2023", "%A, %d %B %Y") -> 1672531199.0
    """
    try:
        dt = datetime.strptime(formatted_timestamp, format)
        return dt.timestamp()
    except Exception as e:
        raise TrackError(e)

