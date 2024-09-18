import time, os, json
import mysql.connector
from lib.errors import Error 
from lib.log import debug, error, info
import lib.utils.path as path
import lib.database.config as config
import lib.database.interface as interface
from lib.errors import Error, TrackError

DEBUG_LEVEL = 2
connection_pool = None

class MySqlDataBase(interface.Database):
    def __init__(self, config: config.MySqlDataBaseConfig, env='prod'): 
        global connection_pool
        try:       
            super().__init__(config, env)
            self.__placeholder = '%s'
            self.env = env
            self.alias = config.get('alias', 'NoAliasProvided')
            debug('Initializing db: {0}'.format(config), DEBUG_LEVEL) 
            try:
                config_args = config['config'][str(env)]
            except:
                raise Exception('Error configuring a MySql database, {0} does not exist in {1}'.format(env, json.dumps(config)))
            try:
              self.username = config_args['username']
              self.host = config_args['host']
              self.port = config_args['port']
              self.database = config_args['database']              
              self.password = config.get('password', None)
              self.__connection = None
            except:                
                raise Exception('The config for MySql requires database, username, host and port and some were not provided for {0}'.format(self.alias))
            if self.password is None:
                self.password = os.environ.get('APP_MYSQL_PWD_{0}'.format(str(env).upper()), None)
            if self.password is None:
                self.password = os.environ.get('APP_MYSQL_PWD', None)
            if self.password is None:
                raise Exception('No password specified for the MySql {0} database, neither in the config nor as APP_MYSQL_PWD_{1} or APP_MYSQL_PWD env variables'.format(self.alias, env))
            try:
                if connection_pool is None:
                    info('Creating a MySQL connection pool')
                    connection_pool = mysql.connector.pooling.MySQLConnectionPool(
                    pool_name="mypool",
                    pool_size=10,  # Number of connections in the pool
                    pool_reset_session=True,
                    connection_timeout=10,  # Wait for 10 seconds for an available connection
                    host=self.host,
                    database=self.database,
                    user=self.username,
                    password=self.password
                )         
                self.reset_connection()
            except Exception as e:
              raise Exception('Could not connect to {0}: {1}'.format(self.alias, str(e)))
            
        except Exception as e:
            raise TrackError(e)  

    def placeholder(self):
        return self.__placeholder
    
    def __del__(self):
        try:            
            self.close()
        except:
            pass

    def __enter__(self):        
        return self

    def __exit__(self,a,b,c):
        self.close()
        pass
    
    def reset_connection(self):
        self.close()
        self.__connection = connection_pool.get_connection()
        if self.__connection is None or not self.__connection.is_connected():
            raise Exception('The MySql connection is not working')
        self.__connection.autocommit = False
        self.__cursor = self.__connection.cursor()

    def close(self):
        try:
            if self.__connection is not None and self.__connection.is_connected():
                debug('Cleaning db {0}'.format(self.alias), DEBUG_LEVEL)                               
                self.__cursor.close()
                debug('Cursor closed', DEBUG_LEVEL)                
                self.__connection.close()
                debug('Connection closed', DEBUG_LEVEL)
                self.__connection = None
                self.__cursor = None
                debug('Cleaning done', DEBUG_LEVEL)
        except Exception as e:
            debug(f'Cleaning failed: {e}', DEBUG_LEVEL)

    def clear_all(self):
        try:            
            self.execute_sql('drop database {0}'.format(self.database))
            self.execute_sql('create database {0}'.format(self.database))
        except Exception as e:
            raise TrackError(e)

    def _execute_sqls(self, sqls=[]):
        try:
            rows = []
            self.begin_transaction()
            sql = ''
            try:
                for sq in sqls:
                    sql = sq
                    rows = self.execute_sql(sql)
                self.commit_transaction()
                return rows
            except Exception as e:            
                self.rollback_transaction()
                raise Exception("Error while executing [{0}]: {1}".format(sql, str(e)))
        except Exception as e:
            raise TrackError(e)

    def execute_sqls(self, sqls=[], max_retries=10):
        try:
            error = ''
            for _ in range(max_retries):
                try:
                    rows = self._execute_sqls(sqls)
                    return rows
                except Exception as e:
                    error = str(e)
                    time.sleep(1)            
            raise Error(error,'mysql.execute_sqls failed after {0} tries. The db is "{1}" '.format(max_retries, self.__database))
        except Exception as e:
            raise TrackError(e)
    
    def _execute_sql(self, sql='', parameters=()):
        try:           
            res = self.__cursor.execute(sql, tuple(parameters))
            rows = self.__cursor.fetchall()  
            return rows
        except mysql.connector.Error as error:
            raise TrackError(error)
        except Exception as e:
            raise TrackError(e)

    def execute_sql(self, sql='', parameters=(), max_retries=2):
        try:               
            error = None
            for _ in range(max_retries):
                try:
                    rows = self._execute_sql(sql, parameters)
                    return rows
                except Exception as e:
                    error = e
            raise Error(error, 'mysql.execute_sql failed after {0} tries. The db is "{1}" and the sql: {2}, and the paramaters: {3}'.format(max_retries, self.alias, sql, str(parameters)))
        except Exception as e:
            raise TrackError(e)
    
    def begin_transaction(self):
        try:
            self.__cursor.reset()
        except Exception as e:
            raise TrackError(e)

    def commit_transaction(self):
        try:
            self.__connection.commit()
        except Exception as e:
            raise TrackError(e)

    def rollback_transaction(self):
        try:
            self.__connection.rollback()
        except Exception as e:
            raise TrackError(e)
