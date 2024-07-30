# This is the the base class exposing all the methods that any DataBase class will fulfill

import uuid
import time
import lib.log as logger
from dataclasses import dataclass
from lib.errors import Error, TrackError

@dataclass
class Entity:
    id: str
    created: int

class DbSpecs:
    prod: any

class DbConfig:
    alias: str
    type: str
    config: DbSpecs

class Database:
    def __init__(self, config:DbConfig, env='prod'):
        """The constructor. Please wrap it in a "with" statement

        Args:
            config any): Any configuration object that is needed for the connection to the database
            env (str, optional): The environment the connection need to connect to. Defaults to 'prod'.
        """ 
        self.__config = config       
        self.__alias = config['alias']
        self.__type = config['type']

    def alias(self):
        return self.__alias
    
    def type(self):
        return self.__type

    def begin_transaction(self):
        """
          Begin the transaction 
          Don't forget to call commit_transaction and rollback_transaction in case of error)
        """        
        pass
    
    def close(self):
        """
        Close and release any resources (cursor, connection...)
        """  
        pass
      
    def commit_transaction(self):
        """Commit the transaction
        """        
        pass

    def rollback_transaction(self):
        """Rollback the transaction
        """   
        pass

    def execute_sqls(self, sqls=[], max_retries=10):
        """Execute the sqls in a transaction

        Args:
            sqls (list, optional): list of sql to execute. Defaults to [].
            max_retries (int, optional): number of retries, every second. Defaults to 10.

        Raises:
            Exception: any exception that occured

        Returns:
            [any]: list of results for the last sql of the list
        """   
        return []
    
    def execute_sql(self, sql='', parameters=(), max_retries=10):
        """Execute the sql

        Args:
            sql (str): sql to execute. Could be 'insert into foo values (%, %)' and the parameters would be ('Bob',6). Defaults to ''.
            parameters ((str)): the list of values to insert/update 
            max_retries (int, optional): number of retries, every second. Defaults to 10.

        Raises:
            Exception: any exception that occured

        Returns:
            [any]: list of results for the last sql of the list
        """   
        return []
    
    def save_entity(self, entity_name:str, entity: Entity):
        pl = '?' if self.type() == 'sqlite' else '%s'
        try:
            self.begin_transaction()
            try:

                # Create the 2 tables if needed:
                self.execute_sql('create table if not exists {0}_meta (name varchar(255) {1}, type varchar(255))'.format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (name)'))
                create_sql = "create table if not exists {0} (id VARCHAR(255) {1})".format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (id)')
                self.execute_sql(create_sql)
                
                # Ensure we work on a dictionary:
                if isinstance(entity, dict):
                    dico = entity
                else:
                    dico = entity.__dict__               
                keys = list(dico.keys())
                keys.sort()

                # Add useful data:          
                if 'id' not in keys:
                    dico['id'] = uuid.uuid4()
                if 'created' not in keys:
                    dico['created'] = time.time()                
                dico['updated'] = time.time()

                # Add the entity fields to the 2 tables:
                keys = list(dico.keys())            
                values = []
                place_holders = []
                for key in keys:
                    typ = str(type(dico[key]))
                    ret = self.execute_sql("select type from {0}_meta where name={1}".format(entity_name, pl),(key,))                
                    if (len(ret) == 0):
                        self.execute_sql("insert into {0}_meta values ({1},{1})".format(entity_name, pl),(key, typ))
                        if not key == 'id':
                            self.execute_sql("ALTER TABLE {0} ADD {1} TEXT".format(entity_name, key))
                    values.append(str(dico[key]))
                    place_holders.append(pl) 
                if len(place_holders) != len(values):
                    logger.logError('Place holders have {0} items and the object has {1} fields'.fromat(len(place_holders), len(keys)))       
                insert_sql = "replace into {0} ({1}) values ({2})".format(entity_name, ','.join(keys), ','.join(place_holders))
                self.execute_sql(insert_sql, tuple(values))

                # Commit:
                self.commit_transaction()

            except Exception as e:                
                self.rollback_transaction()
                raise e
        except Exception as e:
            raise TrackError(e)

    def db_values_to_entity(self, values:list[str], entity_name:str, keys=None, types=None):
        try:
            if keys is None:
                keys = self.execute_sql("select name from {0}_meta".format(entity_name),())
            if types is None:
                types = self.execute_sql("select type from {0}_meta".format(entity_name),())
            dico = {} 
            self.commit_transaction()      
            for i in range(len(values)):
                key = keys[i][0]
                value = values[i]
                typ = types[i][0]
                dico[key]=value #todo cast to typ
            return dico
        except Exception as e:
            raise TrackError(e)

    def get_entity(self, entity_name:str, id: str):
        if id is None:
            raise Error(None, 'Cannot get entity {0} as id is None'.format(entity_name))
        try:
            keys = self.execute_sql("select name from {0}_meta".format(entity_name))
            types = self.execute_sql("select type from {0}_meta".format(entity_name))
            sql = "select {0} from {1} where id='{2}'".format(','.join([item for sublist in keys for item in sublist]), entity_name, id)
            values = self.execute_sql(sql)
            self.commit_transaction()
            if len(values) == 0:
                print(values)
                raise Exception('No results found in the database for this query: {0}'.format(sql))
            return self.db_values_to_entity(values[0], entity_name, keys, types)
        except Exception as e:
            raise TrackError(e)
    
    def clear_all():
        pass

    def get_entities(self, entity_name:str, filter:str=None): 
        try:
            keys = self.execute_sql("select name from {0}_meta".format(entity_name))        
            types = self.execute_sql("select type from {0}_meta".format(entity_name))
            sql = "select {0} from {1}".format(','.join([item for sublist in keys for item in sublist]), entity_name)
            if filter is not None:
                sql = '{0} where {1}'.format(sql, str(filter))
            rows = self.execute_sql(sql)
            self.commit_transaction()
            cache = []
            for row in rows:
                cache.append(self.db_values_to_entity(row, entity_name))
            return cache
        except Exception as e:
            raise TrackError(e)
