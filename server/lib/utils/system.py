import psutil

def can_file_fit_in_memory(file_size_mb: int) -> bool:
    """
    Checks if there is enough available memory to handle a file of the given size.

    Args:
        file_size_mb (int): Size of the file in MB.

    Returns:
        bool: True if there is sufficient memory, False otherwise.
    """
    memory = psutil.virtual_memory()
    available_mb = memory.available / (1024 * 1024)  # Convert bytes to MB
    return available_mb >= file_size_mb