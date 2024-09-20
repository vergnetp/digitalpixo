import time, os
import mysql.connector
from lib.errors import TrackError
import lib.log as logger
import lib.utils as utils
import lib.database.config as config
import lib.database.interface as interface
from typing import List, Tuple, Any, Optional

DEBUG_LEVEL = 11
connection_pool = None

class MySqlDataBase(interface.Database):
    """
    A class that manages the MySQL database connection, connection pooling, and SQL execution.

    This class handles the creation of a connection pool, acquiring connections,
    executing SQL queries, and managing transactions. 
    """
    @utils.profiled_function()
    def __init__(self, config: config.MySqlDataBaseConfig, env: str='prod'):
        """
        Initialize the MySQL database connection.

        Args:
            config (config.MySqlDataBaseConfig): Configuration object for MySQL database.
            env (str, optional): The environment for the connection. Defaults to 'prod'.
        """
        try:
            super().__init__(config, env)
            self.__placeholder = '%s' 
            self.__connection = None
            self.__cursor = None          
            logger.debug(f'Initializing db: {config}', DEBUG_LEVEL)
            
            # Configuration parameters            
            config_args = config['config'].get(str(env), {})           
            self.username = config_args.get('username')
            self.host = config_args.get('host')
            self.port = config_args.get('port')
            self.database = config_args.get('database')
            self.password = config.get('password', None)

            if not all([self.username, self.host, self.port, self.database]):
                raise TrackError(Exception(f'Missing MySQL config parameters for {self.alias()}'))

            # Get password from environment if not provided
            if self.password is None:
                self.password = os.environ.get(f'APP_MYSQL_PWD_{env.upper()}') or os.environ.get('APP_MYSQL_PWD')
                if not self.password:
                    raise TrackError(Exception(f'No password specified for MySQL {self.alias()}.'))

            # Initialize the connection pool if it doesn't exist
            self.create_pool()

            # Get a connection
            self.reset_connection()

        except Exception as e:
            raise TrackError(e)

    @utils.profiled_function()
    def create_pool(self):
        global connection_pool
        if connection_pool is None:               
            logger.info('Creating MySQL connection pool')
            connection_pool = mysql.connector.pooling.MySQLConnectionPool(
                pool_name="mypool",
                pool_size=10,
                pool_reset_session=False,
                connection_timeout=10,
                host=self.host,
                database=self.database,
                user=self.username,
                password=self.password
            )

    def placeholder(self) -> str:
        return self.__placeholder

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close(exc_type)

    
    @utils.profiled_function()
    def reset_connection(self) -> None:
        """
        Reset the MySQL connection by closing the current connection and acquiring a new one from the connection pool.
        Raises an exception if it cannot establish a valid connection.
        """
        self.close()
        self.__connection = connection_pool.get_connection()
        if not self.__connection or not self.__connection.is_connected():
            logger.debug('Attempting to reconnect...', DEBUG_LEVEL)
            self.__connection.reconnect(attempts=3, delay=5)
        if not self.__connection.is_connected():
            raise TrackError(Exception('Failed to reconnect to MySQL.'))
        logger.debug('Connection successfully reestablished.', DEBUG_LEVEL)
        self.__connection.autocommit = False
        self.__cursor = self.__connection.cursor()

    @utils.profiled_function()
    def close(self, error: Optional[Exception] = None) -> None:
        """
        Close the MySQL connection and cursor safely, ensuring both are properly closed and set to None.
        Also ensure any pending sqls are committed (or rollback if error is not None)
        Logs any failure during closure.        
        """
        try:
            total_start = time.time()

            # Step 1: Handle transaction rollback if necessary
            if self.__connection is not None and self.__connection.is_connected():
                transaction_start = time.time()
                if error is None:
                    self.commit_transaction()                    
                else:
                    self.rollback_transaction()
                transaction_end = time.time()
                #print(f'Transaction handling took {transaction_end - transaction_start}s')

                # Step 2: Close the cursor
                if self.__cursor:
                    cursor_close_start = time.time()
                    self.__cursor.close()
                    self.__cursor = None
                    cursor_close_end = time.time()
                    #print(f'Cursor close took {cursor_close_end - cursor_close_start}s')

                # Step 3: Close the connection
                connection_close_start = time.time()
                self.__connection.close()
                self.__connection = None
                connection_close_end = time.time()
                #print(f'Connection close took {connection_close_end - connection_close_start}s')

            total_end = time.time()
            #print(f'Total close operation took {total_end - total_start}s')

        except Exception as e:
            logger.error(f'Error while closing connection of {self.alias()}: {e}')

    def clear_all(self):
        """
        Drop and recreate the entire database. Use with caution as it deletes all tables.
        """
        try:
            self.execute_sql(f'DROP DATABASE {self.database}')
            self.execute_sql(f'CREATE DATABASE {self.database}')
        except Exception as e:
            raise TrackError(e)

    def _execute_sql(self, sql: str, parameters: Tuple[Any, ...] = ()) -> List[Any]:
        """
        Internal method to execute a SQL query with optional parameters.
        Handles errors by raising TrackError if a failure occurs.

        Args:
            sql (str): The SQL query to execute.
            parameters (tuple): Parameters to safely inject into the query.

        Returns:
            list: Result of the query (typically rows from a SELECT query).

        Raises:
            TrackError: If there is a failure executing the query (rollback all pending sqls)
        """
        try:
            self.__cursor.execute(sql,parameters)
            return self.__cursor.fetchall()        
        except Exception as e:            
            raise TrackError(e)

    def execute_sql(self, sql: str = '', parameters: Tuple[Any, ...] = (), auto_commit: bool = False, max_retries: int = 2) -> List[Any]:
        """
        Execute a SQL query with optional parameters, retrying on failure.

        Args:
            sql (str): The SQL query to execute.
            parameters (Tuple[Any, ...], optional): Parameters for the SQL query. Defaults to ().
            auto_commit (bool, optional): Whether to auto commit the transaction. Defaults to False.
            max_retries (int, optional): Number of retries on failure. Defaults to 2.

        Returns:
            List[Any]: Query result.

        Raises:
            TrackError: If the query fails after all retries.
        """
        for _ in range(max_retries):
            try:
                res = self._execute_sql(sql, parameters)                
                if auto_commit:
                    self.commit_transaction()
                return res
            except Exception as e:
                error = e
                time.sleep(1)
        self.rollback_transaction() # will rollback this sql and every previous one that were not committed yet
        raise TrackError(Exception(f'Failed to execute SQL after {max_retries} retries: {error}'))

    def begin_transaction(self) -> None:
        """
        Begin a transaction by resetting the cursor.
        """
        try:
            self.__cursor.reset()
        except Exception as e:
            raise TrackError(e)

    def commit_transaction(self) -> None:
        """
        Commit the current transaction. Can be called multiple time without any harm.
        """
        try:
            self.__connection.commit()
        except Exception as e:
            raise TrackError(e)

    def rollback_transaction(self) -> None:
        """
        Roll back the current transaction. Can be called multiple time without any harm.
        """
        try:
            if self.__connection and self.__connection.is_connected():           
                self.__connection.rollback()
        except Exception as e:
            raise TrackError(e)
