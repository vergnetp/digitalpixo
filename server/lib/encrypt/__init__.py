from Crypto.Cipher import AES
from Crypto.Util.Padding import pad, unpad
from Crypto.Random import get_random_bytes
from Crypto.Protocol.KDF import PBKDF2
import os
import tempfile
from lib.errors import TrackError
import lib.log as logger

DO_LOG = False

def encrypt(data: bytes | str, password: str) -> bytes:
    """
    Encrypts data using AES (CBC mode) with a password-based key derived from PBKDF2.
    
    Args:
        data (bytes | str): The data to be encrypted. Can be a file path or raw data.
        password (str): The password used to derive the encryption key.
    
    Returns:
        bytes: The encrypted data, including the salt, IV, and the encrypted content.
    
    Raises:
        TrackError: If any error occurs during encryption.
    """
    try:
        if isinstance(data, str):
            with open(data, 'rb') as file:
                data = file.read()

        # Generate a random salt
        salt = get_random_bytes(16)
        
        # Derive key from password using PBKDF2
        key = PBKDF2(password, salt, dkLen=32)

        # Create cipher and encrypt the data
        cipher = AES.new(key, AES.MODE_CBC)
        encrypted_data = cipher.encrypt(pad(data, AES.block_size))

        # Combine salt, IV, and encrypted data for return
        return salt + cipher.iv + encrypted_data
    except Exception as e:
        raise TrackError(f"Encryption failed: {str(e)}")


def decrypt(encrypted_data: bytes, password: str) -> bytes:
    """
    Decrypts encrypted data using AES (CBC mode) and the password to derive the key.
    
    Args:
        encrypted_data (bytes | str): The encrypted data containing salt, IV, and the ciphertext. Can be a file path or raw data.
        password (str): The password used to derive the decryption key.
    
    Returns:
        bytes: The decrypted data (original content).
    
    Raises:
        TrackError: If any error occurs during decryption.
    """
    try:
        if isinstance(encrypted_data, str):
            with open(encrypted_data, 'rb') as file:
                encrypted_data = file.read()
        
        # Extract salt, IV, and encrypted content
        salt, iv, encrypted_content = encrypted_data[:16], encrypted_data[16:32], encrypted_data[32:]

        # Derive the key using PBKDF2
        key = PBKDF2(password, salt, dkLen=32)

        # Create cipher and decrypt the data
        cipher = AES.new(key, AES.MODE_CBC, iv)
        decrypted_data = unpad(cipher.decrypt(encrypted_content), AES.block_size)

        return decrypted_data
    except Exception as e:
        raise TrackError(f"Decryption failed: {str(e)}")


def save_temp(data: bytes | str, password: str = None, suffix='.dat') -> str:
    """
    Saves data to a temporary file, optionally encrypting it.

    Args:
        data (bytes | str): The data to save. Can be a file path (string) or raw bytes.
        password (str): An optional password for encrypting the data.
        suffix (str): An optional suffix for the file, e.g. '.docx'. Defaults to '.dat'.

    Returns:
        str: The path to the temporary file containing the saved data.

    Raises:
        TrackError: If an error occurs during file creation or encryption.
    """
    try:
        # Handle file paths or raw data
        if isinstance(data, str):
            if not os.path.exists(data):
                raise TrackError(f'Cannot copy this file to temp as it does not exist: {data}')
            # Read file content if a path is provided
            with open(data, 'rb') as file:
                raw_data = file.read()
        elif isinstance(data, bytes):
            raw_data = data
        else:
            raise TrackError("Invalid data type: Must be bytes or a valid file path.")

        # Encrypt data if a password is provided
        final_data = encrypt(raw_data, password) if password else raw_data

        # Create a named temporary file
        temp_file = tempfile.NamedTemporaryFile(delete=False, suffix=suffix)
        #import lib.utils as utils
        #temp_file = utils.save_temp_file(final_data,'todel.docx')
        #return temp_file
        try:
            with open(temp_file.name, 'wb') as file:
                file.write(final_data)
            if DO_LOG:
                logger.log(f'Securely created file {temp_file.name}')
            return temp_file.name
        except Exception as write_error:
            # Clean up if writing to the file fails
            os.unlink(temp_file.name)
            raise write_error

    except Exception as e:
        raise TrackError(f"Failed to save data to temporary file: {e}") from e


def delete_file_securely(file_path: str):
    """
    Securely deletes a file by overwriting it with random data before removing it.
    
    Args:
        file_path (str): The path to the file to be securely deleted.
    
    EXCEPTION SAFE
    """
    try:       
        # Overwrite file content with random data
        with open(file_path, 'wb') as file:
            file.write(os.urandom(1024))
        
        # Delete the file
        os.remove(file_path)
        if DO_LOG:
            logger.log(f'Securely deleted file {file_path}')
    except Exception as e:
        print(f"Failed to securely delete file {file_path}: {str(e)}")

