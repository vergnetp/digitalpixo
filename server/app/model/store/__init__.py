import time
import lib.database.factory as factory
from lib.errors import Error, TrackError

class Store():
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
            id = ret[0][0]            
            return self.__db.get_entity('orders', id)
        except Exception as e:
            raise TrackError(e)
              
    def get_price_by_nickname(self, price_nickname):
        try:
            ret = self.__db.execute_sql("select id from prices where nickname='{0}'".format(price_nickname))
            id = ret[0][0]           
            return self.__db.get_entity('prices', id)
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
