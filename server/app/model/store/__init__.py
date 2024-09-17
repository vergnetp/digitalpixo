import threading, uuid, json, queue, atexit
import lib.database.factory as factory
import lib.log as logger
from lib.errors import Error, TrackError

class Store():
    '''
    Wrap the logic to persist the entities (i.e., any object/dictionary with at least an 'id' field).
    Currently returns them with their values serialized.
    In the 'get' methods, if 'get by id' is not found, raise a TrackError. 
    If 'get by some field' is not found, return None.    
    TODO: add an option to deserialize.
    '''
    def __init__(self, alias='default', env='prod', id=None):
        try:
            self.__id = id            
            if self.__id is None:
                import inspect
                frame = inspect.currentframe()       
                caller_frame = frame.f_back       
                caller_info = f'{caller_frame.f_code.co_filename}.{caller_frame.f_code.co_name} (line {caller_frame.f_lineno})'
                self.__id = caller_info
            self.__id = f'server{self.__id.split('server')[-1]}'
            logger.debug(f'Store "{self.__id}" created.')
            self.alias = alias      
            self.env = env
            self.__db = factory.get_database(self.alias, self.env)
            self.__queue = queue.Queue()
            self.__thread = threading.Thread(target=self.worker)
            self.__thread.start()
            # Register the close method to be called on exit
            atexit.register(self.close)
        except Exception as e:
            raise TrackError(e)

    def __enter__(self):
       return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close()

    def __del__(self):
        self.close()

    def clear_all(self):
        '''
        Delete the entire store (e.g. will delete all tables of a database)

        USE WITH CAUTION
        '''
        try:
            self.__db.clear_all()
        except Exception as e:
            raise TrackError(e)        
        
    def close(self):
        try:
            if self.__thread.is_alive():
                logger.debug('Worker thread is alive, asking to stop it...')
                
                self.__queue.put(None)  # Send sentinel to stop the worker
                logger.debug('Sentinel put in queue, waiting for queue to join...')
                
                self.__queue.join()  # Wait for all tasks to be processed
                logger.debug('Queue joined, now joining thread...')
                
                self.__thread.join()  # Ensure the thread is finished
                logger.debug('Thread successfully joined')
            
            logger.debug('Closing the database...')
            self.__db.close()
            logger.debug(f'Store "{self.__id}" properly closed.')
        except Exception as e:
            logger.debug(f"Error during close of the store {self.__id}: {e}")

    def worker(self):
        while True:
            task = self.__queue.get()
            logger.debug(f"Worker received task: {task}")
            try:
                if task is None:
                    logger.debug("None received, exiting worker thread.")
                    break  # Exit the loop, expect the thread to stop
                # Process the task         
                self.__db.save_entity(
                    task.get('entity_name', 'No_entity_name_provided'),
                    task.get('entity', None)
                )
            except Exception as e:
                logger.error(f"Unexpected error in worker thread: {e}")
            finally:
                logger.debug("Marking task as done")
                self.__queue.task_done()  # Always mark the task as done
        logger.debug("Worker thread loop exited")


    def save_entity(self, entity_name: str, entity, background: bool = True):
        """
        Save an entity to the database.

        Args:
            entity_name (str): The name of the entity type (e.g., 'users', 'products').
            entity (dict): The entity data to be saved.
            background (bool, optional): Whether to save the entity in a background thread. Defaults to True, but should be used only if you don't expect to retrieve the entity any time soon, or don't care about potential failure.

        Raises:
            TrackError: If saving fails and `background` is set to False.
        """
        if not background:
            try:
                self.__db.save_entity(entity_name, entity)
            except Exception as e:
                raise TrackError(e)
        else:
           self.__queue.put({'entity_name': entity_name, 'entity': entity})


    def get_entity(self, entity_name: str, entity_id: str, cast: bool = False, exception_safe: bool = True):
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
            return self.__db.get_entity(entity_name, entity_id, cast)
        except Exception as e:
            error = Error(e, f"Could not get entity {entity_id} from {entity_name}")
            if exception_safe:
                logger.error(error)
                return None
            else:
                raise TrackError(error)

    def get_entity_by(self, entity_name: str, pattern, cast: bool = False, exception_safe: bool = True):
        """
        Retrieve an entity from the database by a matching pattern.

        Args:
            entity_name (str): The name of the entity type.
            pattern (dict or object): The pattern used for matching entity records.
            cast (bool, optional): Whether to cast the result into a specific format. Defaults to False.
            exception_safe (bool, optional): Whether to catch exceptions and return None if errors occur. Defaults to True.

        Returns:
            dict or None: The matched entity data or None if not found or an error occurs (if `exception_safe` is True).

        Raises:
            TrackError: If retrieving the entity fails and `exception_safe` is set to False.
        """        
        try:
            # Ensure pattern is a dictionary            
            if not isinstance(pattern, dict):
                pattern = pattern.__dict__
           
            keys = list(pattern.keys())
            where_clauses = []
            values = []
            
            for key in keys:
                where_clauses.append(f"{key}={self.__db.placeholder()}")
                values.append(pattern[key])

            where_clause = " and ".join(where_clauses)
            query = f"SELECT id FROM {entity_name} WHERE {where_clause}"
            
            ret = self.__db.execute_sql(query, tuple(values))
            
            if ret:
                entity_id = ret[0][0]
                return self.get_entity(entity_name, entity_id, cast, exception_safe)
            else:
                raise Exception('No id found matching the pattern')
        except Exception as e:
            logger.debug(f"Could not get entity by {json.dumps(pattern)} from {entity_name}")
            if exception_safe:                
                return None
            else:
                raise TrackError(e)


    def save_product(self, product): 
        try:
            self.__db.save_entity('products', product)
        except Exception as e:
            raise TrackError(e)

    def save_price(self, price):
        try:
            self.__db.save_entity('prices', price)
        except Exception as e:
            raise TrackError(e)

    def save_order(self, order):
        try:
            self.__db.save_entity('orders', order)
        except Exception as e:
            raise TrackError(e)

    def save_customer(self, customer):
        try:
            self.__db.save_entity('customers', customer)
        except Exception as e:
            raise TrackError(e)

    def save_user(self, user):
        try:
            self.__db.save_entity('users', user)
        except Exception as e:
            raise TrackError(e)

    def get_user(self, id):
        try:
            return self.__db.get_entity('users', id)
        except Exception as e:
            raise TrackError(e)
        
    def get_user_by_email(self, email):
        try:
            ret = self.__db.execute_sql("select id from users where email='{0}'".format(email))
            if len(ret) > 0:
                id = ret[0][0]           
                return self.__db.get_entity('users', id)
            else:
                return None
        except Exception as e:
            raise TrackError(e)

    def get_customer_by_email(self, email):
        try:
            ret = self.__db.execute_sql("select id from customers where email='{0}'".format(email))
            if len(ret) > 0:
                id = ret[0][0]
                return self.__db.get_entity('customers', id)
            else:
                return None
        except Exception as e:
            raise TrackError(e)
               
    def get_product(self, id):
        try:
            return self.__db.get_entity('products', id)
        except Exception as e:
            raise TrackError(e)

    def get_price(self, id):
        try:
            return self.__db.get_entity('prices', id)
        except Exception as e:
            raise TrackError(e)

    def get_order_by_field(self, field_name, value):
        try:
            ret = self.__db.execute_sql("select id from orders where {0}='{1}'".format(field_name, str(value)))
            if len(ret) > 0:
                id = ret[0][0]            
                return self.__db.get_entity('orders', id)
            else:
                return None
        except Exception as e:
            raise TrackError(e)
              
    def get_price_by_nickname(self, price_nickname):
        try:
            ret = self.__db.execute_sql("select id from prices where nickname='{0}'".format(price_nickname))
            if len(ret) > 0:
                id = ret[0][0]           
                return self.__db.get_entity('prices', id)
            else:
                return None
        except Exception as e:
            raise TrackError(e)     
         
    def get_orders(self, filter: str=''):
        try:
            return self.__db.get_entities('orders', filter)
        except Exception as e:
            raise TrackError(e)  
    
    def get_order(self, id):
        try:
            return self.__db.get_entity('orders', id)
        except Exception as e:
            raise TrackError(e)

    def get_customer(self, id):
        try:
            return self.__db.get_entity('customers', id)
        except Exception as e:
            raise TrackError(e)

    def save_task(self, task):
        try:
            self.__db.save_entity('tasks', task)
        except Exception as e:
            raise TrackError(e)

    def get_task(self, id):
        try:
            return self.__db.get_entity('tasks', id)
        except Exception as e:
            raise TrackError(e)