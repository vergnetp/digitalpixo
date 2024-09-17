# This is the the base class exposing all the methods that any DataBase class will fulfill

import uuid
import time
import lib.log as logger
from dataclasses import dataclass
from lib.errors import Error, TrackError
import lib.utils as utils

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

    def placeholder(self):
        '''
        Returns the sql placeholder for the given database (e.g. '?' for sqlite)
        '''
        pass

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
        '''
        Insert or replace an entity. It only needs to have an 'id' field.
        NB. It will add a 'created' and an 'updated' fields, which are serialized timestamps ('updated' is updated every time the entity is modified)
        For example, saving {'id':'5f5f-fef5', 'newField':'whatever'} will add the newField to any existing '5f5f-fef5' entity (or replace the value).
        The entity can be a python object or a dictionary.
        The values are serialized (using str), worth bearing in mind in case of list or nested objects.
        The true type of each value is saved inb the db.
        '''
        pl = self.placeholder()
        or_replace = ''
        on_duplicate_meta = ''
        on_duplicate = ''
        if self.type() == 'sqlite':
            or_replace = 'or replace'
        else:
            on_duplicate_meta = 'ON DUPLICATE KEY UPDATE name=COALESCE(VALUES(name),name),type=COALESCE(VALUES(type),type)'
            on_duplicate = 'ON DUPLICATE KEY UPDATE '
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
                dico = {key: dico[key] for key in sorted(dico)}

                keys = list(dico.keys())                

                # Add useful data:          
                if 'id' not in keys:
                    dico['id'] = uuid.uuid4()
                if 'created' not in keys:
                    dico['created'] = utils.get_now()               
                dico['updated'] = utils.get_now()
                day, month, year = utils.get_current_date()
                dico['Updated_day'] = day
                dico['Updated_month'] = month
                dico['Updated_year'] = year

                # Add the entity fields to the 2 tables:
                keys = list(dico.keys())            
                values = []
                place_holders = []
                duplicates = []
                for key in keys:
                    if not on_duplicate == '':
                        duplicates.append(f'{key}=COALESCE(VALUES({key}),{key})')                        
                    typ = str(type(dico[key]))
                    ret = self.execute_sql("select type from {0}_meta where name={1}".format(entity_name, pl),(key,))                
                    if (len(ret) == 0):
                        logger.info(f'A new column will be added to the {entity_name} table: {key}')
                        self.execute_sql(f"insert {or_replace} into {entity_name}_meta values ({pl},{pl}) {on_duplicate_meta}".format(entity_name, pl),(key, typ))
                        if not key == 'id':
                            self.execute_sql("ALTER TABLE {0} ADD {1} TEXT".format(entity_name, key))
                    else:
                        if dico[key] is not None and ret[0][0] == "<class 'NoneType'>":
                            self.execute_sql(f"insert {or_replace} into {entity_name}_meta values ({pl},{pl}) {on_duplicate_meta}",(key, typ))
                    values.append(str(dico[key]))
                    place_holders.append(pl) 
                if len(place_holders) != len(values):
                    logger.error('Place holders have {0} items and the object has {1} fields'.format(len(place_holders), len(keys)))   
                if not on_duplicate == '':
                    on_duplicate = f'{on_duplicate} {','.join(duplicates)}'    
                insert_sql = f"insert {or_replace} into {entity_name} ({','.join(keys)}) values ({','.join(place_holders)}) {on_duplicate}"                
                self.execute_sql(insert_sql, tuple(values))

                # Commit:
                self.commit_transaction()

            except Exception as e:                
                self.rollback_transaction()
                raise e
        except Exception as e:
            raise TrackError(e)

    def db_values_to_entity(self, values:list[str], entity_name:str, keys=None, types=None, cast=False):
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
                target_type = types[i][0]
                dico[key]=value
                if cast:
                    dico[key] = utils.safe_deserialize(value, target_type)
            return dico
        except Exception as e:
            raise TrackError(e)

    def get_entity(self, entity_name:str, id: str, cast: bool=False):
        '''
        Returns the entity based on its id.
        If it i snot found, it returns None.
        If it exist, it will return it as a python dictionary, with at least 3 fields ('id', 'created' and 'updated', with the latest 2 being timestamps).
        If cast is True, the values will be casted to their original types (or remain serialized if the cast fails).
        Otherwise, every field will remain serialized and the client code need to know how to handle it.
        This is the default as it is more efficient and often the client only pass it through to a webservice, which use serialized objects anyway.
        '''        
        try:
            if id is None:
                raise Exception('Cannot get entity {0} as id is None'.format(entity_name))
        
            # Create the 2 tables if needed:
            self.execute_sql('create table if not exists {0}_meta (name varchar(255) {1}, type varchar(255))'.format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (name)'))
            create_sql = "create table if not exists {0} (id VARCHAR(255) {1})".format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (id)')
            self.execute_sql(create_sql)

            keys = self.execute_sql("select name from {0}_meta".format(entity_name))
            types = self.execute_sql("select type from {0}_meta".format(entity_name))
            sql = "select {0} from {1} where id='{2}'".format(','.join([item for sublist in keys for item in sublist]), entity_name, id)
            values = self.execute_sql(sql)
            self.commit_transaction()
            if len(values) == 0:                
                return None
            return self.db_values_to_entity(values[0], entity_name, keys, types, cast)
        except Exception as e:
            raise TrackError(e)
    
    def clear_all():
        pass

    def get_entities(self, entity_name:str, filter:str=None, cast: bool=False):
        '''
        Return the list of all the entities (dictionary)
        '''
        try:
            # Create the 2 tables if needed:
            self.execute_sql('create table if not exists {0}_meta (name varchar(255) {1}, type varchar(255))'.format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (name)'))
            create_sql = "create table if not exists {0} (id VARCHAR(255) {1})".format(entity_name, 'PRIMARY KEY' if self.type() == 'sqlite' else ',PRIMARY KEY (id)')
            self.execute_sql(create_sql)

            keys = self.execute_sql("select name from {0}_meta".format(entity_name))        
            types = self.execute_sql("select type from {0}_meta".format(entity_name))
            sql = "select {0} from {1}".format(','.join([item for sublist in keys for item in sublist]), entity_name)
            if filter is not None:
                sql = '{0} where {1}'.format(sql, str(filter))
            rows = self.execute_sql(sql)
            self.commit_transaction()
            cache = []
            for row in rows:
                cache.append(self.db_values_to_entity(row, entity_name, types, cast))
            return cache
        except Exception as e:
            raise TrackError(e)
