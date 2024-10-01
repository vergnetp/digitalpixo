@echo off
echo %DATE% %TIME% >> log.txt
echo "Starting backup..." >> log.txt

:: Set the backup date using Windows date format (YYYYMMDD)
set BACKUP_DATE=digitalpixo_db_%DATE:~6,4%%DATE:~3,2%%DATE:~0,2%.sql.gz

echo The file will be: %BACKUP_DATE% >> log.txt

:: Connect to remote server and create the MySQL dump
ssh root@SERVER_IP_REDACTED "mysqldump -u root -p'%APP_ADMIN_TOKEN%' digitalpixo_db | gzip > %BACKUP_DATE%" && (
    echo Backup created on the server: %BACKUP_DATE% >> log.txt
) || (
    echo "Failed to create backup on the server" >> log.txt
    exit /b 1
)

:: Download the backup to the local machine
set LOCAL_BACKUP_DIR=%cd%\backups
echo Will download the backup to %LOCAL_BACKUP_DIR%\%BACKUP_DATE% >> log.txt

scp root@SERVER_IP_REDACTED:%BACKUP_DATE% backups && (
    echo "Backup successfully downloaded to %LOCAL_BACKUP_DIR%\%BACKUP_DATE%" >> log.txt
) || (
    echo "Failed to download backup" >> log.txt
    exit /b 1
)

echo "Backup finished!" >> log.txt
