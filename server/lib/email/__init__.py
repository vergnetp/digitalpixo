import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def send_email(subject:str, recipients: list[str], text: str=None, html: str=None):
    sender = 'robinworld.contact@gmail.com'
    password = 'rnjf ffeu rvzl phye'
    msg = MIMEMultipart('alternative')
    msg['Subject'] = subject
    msg['From'] = sender
    msg['To'] = ', '.join(recipients)
    if text is None:
        text = str(html)
    part1 = MIMEText(text, 'plain')    
    msg.attach(part1)
    if html is not None:
        part2 = MIMEText(html, 'html')
        msg.attach(part2)
    with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp_server:
       smtp_server.ehlo()       
       smtp_server.login(sender, password)       
       smtp_server.sendmail(sender, recipients, msg.as_string())   
