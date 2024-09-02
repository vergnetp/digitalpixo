import datetime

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
    return datetime.datetime.now().strftime(format)
