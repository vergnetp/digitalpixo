import smtplib
import os
import ssl
import zipfile
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
from typing import List, Optional
import lib.log as logger
from lib.errors import TrackError
MAX_FILE_SIZE_MB = 25 # MB file size limit

def compress_file(file_path):
    try:
        zip_path = file_path + ".zip"
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
            zipf.write(file_path, os.path.basename(file_path))
        return zip_path
    except Exception as e:
        raise TrackError(e)
    
def send_email(subject: str, recipients: List[str], text: Optional[str] = None, html: Optional[str] = None, 
               use_gmail: bool = False, attached_file_path: Optional[str] = None, compress: Optional[bool] = False):
    """
    Sends an email with optional text, HTML content, and an attached file.

    Args:
        subject (str): Subject of the email.
        recipients (List[str]): List of recipient email addresses.
        text (Optional[str]): Plain text version of the email content. Defaults to None.
        html (Optional[str]): HTML version of the email content. Defaults to None.
        use_gmail (bool): Whether to use Gmail as the SMTP server. If False, a private email server is used. Defaults to False.
        attached_file_path (Optional[str]): Path to a file to attach to the email. Defaults to None.
        compress (Optiona[bool]): Wether to zip the attached file. Default to False.
        
    Raises:
        Exception: If there is an error during the email sending process (error is logged as well)
    """
    try:
        if compress:
            attached_file_path = compress_file(attached_file_path)

        if attached_file_path and os.path.getsize(attached_file_path) > MAX_FILE_SIZE_MB * 1024 * 1024:
            raise Exception(f"File size exceeds {MAX_FILE_SIZE_MB} MB limit. Please reduce file size or use another method to share the file.")
        
        # Set SMTP server and sender credentials
        if use_gmail:
            smtp_server = 'smtp.gmail.com'
            sender = 'robinworld.contact@gmail.com'
            password = 'rnjf ffeu rvzl phye'  # Ideally, avoid hardcoding passwords
        else:
            smtp_server = "mail.privateemail.com"
            sender = 'contact@digitalpixo.com'
            password = os.environ.get("APP_ADMIN_TOKEN", "")
        
        # Create the email message container
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = sender
        msg['To'] = ', '.join(recipients)
        
        # Fallback to use HTML content as plain text if no plain text is provided
        if text is None and html:
            text = html
        
        # Attach plain text part
        part1 = MIMEText(text, 'plain')
        msg.attach(part1)
        
        # Attach HTML part (if provided)
        if html:
            part2 = MIMEText(html, 'html')
            msg.attach(part2)
        
        # Attach a file (if provided)
        if attached_file_path:
            try:
                with open(attached_file_path, 'rb') as file:
                    # Create a MIMEBase object for the file attachment
                    part = MIMEBase('application', 'octet-stream')
                    part.set_payload(file.read())
                
                # Encode the file to base64
                encoders.encode_base64(part)
                
                # Add header to the attachment
                part.add_header('Content-Disposition', f'attachment; filename={os.path.basename(attached_file_path)}')
                
                # Attach the file part to the email
                msg.attach(part)
            except FileNotFoundError:
                raise Exception(f"Attached file '{attached_file_path}' not found.")
            except Exception as e:
                raise Exception(f"Error attaching file: {e}")
        
        # Secure the connection with SSL and send the email
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(smtp_server, 465, context=context) as server:
            server.login(sender, password)
            server.sendmail(sender, recipients, msg.as_string())
        logger.info(f"Email sent successfully to {recipients} with subject: {subject}")

    except Exception as e:
        logger.error(f"Error sending Email to {recipients} with subject: {subject}. Error: {e}")
        raise Exception(f"Failed to send email to {recipients}: {e}")
    finally:
        if compress:
            try:
                os.remove(attached_file_path)
            except:
                pass
