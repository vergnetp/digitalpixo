import threading
import uuid
import time
import json
import queue
import atexit
import inspect
from typing import List, Dict, Any, Optional, Union
import lib.database.factory
import lib.database.interface
import lib.log as logger
import lib.utils as utils
from lib.errors import Error, TrackError

DEBUG_LEVEL = 4
VERBOSE_DEBUG_LEVEL = 11


class Store:
    """
    A class for handling persistence of entities (objects or dictionaries with at least an 'id' field) in a database.

    This class manages the lifecycle of a store with threading for background persistence. 
    It provides methods to save and retrieve entities, either synchronously or asynchronously. 
    The store creates a new database connection for each operation, leveraging connection pooling if available.

    Attributes:
        alias (str): The database alias to connect to.
        env (str): The environment configuration (e.g., 'prod', 'dev').
        id (str): Unique identifier for the store, useful for debugging.
    """

    @utils.profiled_function()
    def __init__(self, alias: str = 'default', env: str = 'prod', id: Optional[str] = None) -> None:
        """
        Initialize the Store with optional database alias and environment.

        Args:
            alias (str, optional): The alias for the database. Defaults to 'default'.
            env (str, optional): The environment name (e.g., 'prod', 'dev'). Defaults to 'prod'.
            id (str, optional): A unique identifier for the store, primarily used for logging. If None, it will be generated
                based on the calling context.

        Raises:
            TrackError: If any error occurs during initialization.
        """
        try:
            if id is None:
                import inspect
                frame = inspect.currentframe()       
                caller_frame = frame.f_back       
                id = f"server{caller_frame.f_code.co_filename.split('server')[-1]}.{caller_frame.f_code.co_name} (line {caller_frame.f_lineno})"
            self.__id = id or f'{uuid.uuid4()}'            
            self.alias = alias
            self.env = env
            self.initialize()
            self.__queue = queue.Queue()
            self.__thread = threading.Thread(target=self.worker)
            self.__thread.start()
            atexit.register(self.close)
            logger.debug(f'Store "{self.__id}" created.', DEBUG_LEVEL)
        except Exception as e:
            raise TrackError(e)

    def initialize(self) -> None:
        """Initialize the store with table names for different entities."""
        self.product = 'products'
        self.price = 'prices'
        self.order = 'orders'
        self.customer = 'customers'
        self.user = 'users'
        self.request = 'requests'
        self.translation = 'translations'
    
    @utils.profiled_function()
    def __get_db(self, background=False) -> lib.database.interface.Database:
        """Private method to get a database object."""
        return lib.database.factory.get_database(self.alias, self.env, background)

    def __enter__(self) -> 'Store':
        """Enter the runtime context related to the Store."""
        return self

    def __exit__(self, exc_type: Optional[type], exc_value: Optional[BaseException], traceback: Optional[Exception]) -> None:
        """Exit the runtime context and close the Store."""
        self.close()

    def __del__(self) -> None:
        """Destructor to ensure resources are cleaned up properly."""
        self.close()

    def clear_all(self) -> None:
        """
        Delete all data from the store (e.g., drop all tables in the database).

        USE WITH CAUTION: This will remove all persistent data.

        Raises:
            TrackError: If clearing fails.
        """
        try:
            self.__db.clear_all()
        except Exception as e:
            raise TrackError(e)

    def open(self):
        '''
        Call this to initialize the storing system behind (e.g. creating mysql connection pools)
        '''
        with self.__get_db() as db:
            pass

    @utils.profiled_function()
    def close(self) -> None:
        """Cleanly shut down the worker thread and close the store."""
        try:
            if self.__thread.is_alive():
                logger.debug('Worker thread is alive, asking to stop it...', VERBOSE_DEBUG_LEVEL)
                self.__queue.put(None)  # Send sentinel to stop the worker
                logger.debug('Sentinel put in queue, waiting for queue to join...', VERBOSE_DEBUG_LEVEL)
                self.__queue.join()  # Wait for all tasks to be processed
                logger.debug('Queue joined, now joining thread...', VERBOSE_DEBUG_LEVEL)
                self.__thread.join()  # Ensure the thread is finished
                logger.debug('Thread successfully joined', VERBOSE_DEBUG_LEVEL)
            logger.info(f'Store "{self.__id}" properly closed.')
        except Exception as e:
            logger.error(f"Error during close of the store {self.__id}: {e}")

    def worker(self) -> None:
        """Worker method for processing tasks in the background."""
        while True:
            task = self.__queue.get()
            logger.debug(f"Worker received task: {task}")
            try:
                if task is None:
                    logger.debug("None received, exiting worker thread.")
                    break  # Exit the loop, expect the thread to stop
                # Process the task
                with self.__get_db(background=True) as db:
                    db.save_entity(
                        task.get('entity_name', 'No_entity_name_provided'),
                        task.get('entity', None)
                    )
            except Exception as e:
                logger.error(f"Unexpected error in worker thread: {e}")
            finally:
                logger.debug("Marking task as done", VERBOSE_DEBUG_LEVEL)
                self.__queue.task_done()
        logger.debug("Worker thread loop exited", VERBOSE_DEBUG_LEVEL)

    def _save_entity(self, entity_name: str, entity: Dict[str, Any], background: bool = True) -> None:
        """
        Save an entity to the database, either synchronously or asynchronously.

        Args:
            entity_name (str): The name of the entity type (e.g., 'users', 'products').
            entity (dict): The entity data to be saved.
            background (bool, optional): Whether to save the entity in a background thread. Defaults to True.

        Raises:
            TrackError: If saving fails and `background` is set to False.
        """
        if not background:
            try:
                with self.__get_db(background=False) as db:
                    db.save_entity(entity_name, entity)
            except Exception as e:
                raise TrackError(e)
        else:
            self.__queue.put({'entity_name': entity_name, 'entity': entity})

    @utils.profiled_function()
    def save_entity(self, entity_name: str, entity: Dict[str, Any]) -> None:
        """
        Save an entity to the database synchronously.

        Args:
            entity_name (str): The name of the entity type (e.g., 'users', 'products').
            entity (dict): The entity data to be saved.

        Raises:
            TrackError: If saving fails.
        """
        self._save_entity(entity_name, entity, background=False)

    def launch_save_entity(self, entity_name: str, entity: Dict[str, Any]) -> None:
        """
        Enqueue the request to save an entity to the database asynchronously.

        Args:
            entity_name (str): The name of the entity type (e.g., 'users', 'products').
            entity (dict): The entity data to be saved.

        Raises:
            TrackError: If saving fails.
        """
        self._save_entity(entity_name, entity, background=True)

    @utils.profiled_function()
    def get_entity(self, entity_name: str, entity_id: str, cast: bool = False, exception_safe: bool = True) -> Optional[Dict[str, Any]]:
        """
        Retrieve an entity from the database by its ID.

        Args:
            entity_name (str): The name of the entity type.
            entity_id (str): The unique identifier of the entity.
            cast (bool, optional): Whether to cast the result into a specific format. Defaults to False.
            exception_safe (bool, optional): Whether to catch exceptions and return None if errors occur. Defaults to True.

        Returns:
            dict or None: The entity data or None if not found or an error occurs (if `exception_safe` is True).

        Raises:
            TrackError: If retrieving the entity fails and `exception_safe` is set to False.
        """
        try:
            with self.__get_db(background=False) as db:
                return db.get_entity(entity_name, entity_id, cast)
        except Exception as e:
            error = Error(e, f"Could not get entity with id '{entity_id}' from {entity_name}")
            if exception_safe:
                logger.error(error)
                return None
            else:
                raise TrackError(error)

    @utils.profiled_function()
    def get_entity_by(self, entity_name: str, pattern: Union[Dict[str, Any], Any], cast: bool = False, exception_safe: bool = True) -> Optional[Dict[str, Any]]:
        """
        Retrieve an entity from the database by a matching pattern.

        Args:
            entity_name (str): The name of the entity type.
            pattern (dict or object): The pattern used for matching entity records.
            cast (bool, optional): Whether to cast the result into a specific format. Defaults to False.
            exception_safe (bool, optional): Whether to catch exceptions and return None if errors occur. Defaults to True.

        Returns:
            dict or None: The matched entity data or None if not found or an error occurs and `exception_safe` is True.

        Raises:
            TrackError: If retrieving the entity fails and `exception_safe` is set to False.
        """
        try:
            if not isinstance(pattern, dict):
                pattern = pattern.__dict__           

            with self.__get_db() as db:   
                keys = list(pattern.keys())
                where_clauses = [f"{key}={db.placeholder()}" for key in keys]
                values = [pattern[key] for key in keys]
                where_clause = " and ".join(where_clauses)
                query = f"SELECT id FROM {entity_name} WHERE {where_clause}"             
                ret = db.execute_sql(query, tuple(values))
                if ret and len(ret) > 0 and len(ret[0]) > 0:
                    entity_id = ret[0][0]
                    return db.get_entity(entity_name, entity_id, cast)
                else:
                    return None
        except Exception as e:
            logger.debug(f"Could not get entity by {json.dumps(pattern)} from {entity_name}")
            if exception_safe:
                return None
            else:
                raise TrackError(e)       
