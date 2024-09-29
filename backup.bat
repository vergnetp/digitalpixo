echo %DATE% %TIME% >> log.txt
echo "Starting backup..." >> log.txt
ssh root@SERVER_IP_REDACTED "mysqldump -u root -p'%APP_ADMIN_TOKEN%' digitalpixo_db | gzip > digitalpixo_db_$(date +\\%Y\\%m\\%d).sql.gz && echo Backup created on the server cwd: digitalpixo_db_$(date +\\%Y\\%m\\%d).sql.gz" 
set BACKUP_DATE=digitalpixo_db_%DATE:~6,4%%DATE:~3,2%%DATE:~0,2%.sql.gz
echo Will download the backup to the local backups folder: %BACKUP_DATE% >> log.txt
scp root@SERVER_IP_REDACTED:%BACKUP_DATE% backups
echo "Backup finished!" >> log.txt