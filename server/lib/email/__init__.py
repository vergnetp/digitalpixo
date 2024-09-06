import smtplib, os, ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def send_email(subject:str, recipients: list[str], text: str=None, html: str=None, use_gmail: bool=False):
    if use_gmail:
        smtp_server = 'smtp.gmail.com'
        sender = 'robinworld.contact@gmail.com'
        password = 'rnjf ffeu rvzl phye'
    else:
        smtp_server = "mail.privateemail.com"
        sender = 'contact@digitalpixo.com'
        password = os.environ.get("APP_ADMIN_TOKEN","")
    context = ssl.create_default_context() 
    msg = MIMEMultipart('alternative')
    msg['Subject'] = subject
    msg['From'] = sender
    msg['To'] = ','.join(recipients)
    if text is None:
        text = str(html)
    part1 = MIMEText(text, 'plain')    
    msg.attach(part1)
    if html is not None:
        part2 = MIMEText(html, 'html')
        msg.attach(part2)
    with smtplib.SMTP_SSL(smtp_server, 465, context=context) as smtp_server:      
       smtp_server.login(sender, password)
       smtp_server.sendmail(sender, recipients, msg.as_string())   
