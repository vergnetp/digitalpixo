import lib.database.factory as factory
from lib.errors import Error, TrackError

class Store():
    '''
    Wrap the logic to persist the entities (i.e any object/dictionary with at least an 'id' field).
    Currently return them with their values serialized.
    Currently, in the gets, if get by id is not found, raise a TrackError. If get by some field is not found, return None.
    todo: add a option to deserialize    
    '''
    def __init__(self, alias='default', env='prod'):
        try:
            self.alias = alias      
            self.env = env
            self.__db = factory.get_database(self.alias, self.env)
        except Exception as e:
            raise TrackError(e)

    def __enter__(self):
       return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close()

    def __del__(self):
        self.close()

    def close(self):
        try:
            self.__db.close()
        except:
            pass

    def clear_all(self):
        try:
            self.__db.clear_all()
        except Exception as e:
            raise TrackError(e)

    #def safe_save(self, entity_name: str, entity, background: bool=True)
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