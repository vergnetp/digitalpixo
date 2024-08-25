import json
import traceback, sys

class Error(Exception):
    """
    Error is to be raised when you want to want to add custom description or action (for support purpose mainly).

    When converted to string, it will pretty print the chained Errors down to the possible unhandled error.

    Note that the critical flag bubble up once True
    """    
    def __init__(self, error=None, description=None, action=None, critical=False,location=None):
        if description is not None:
            self.description = description
        if action is not None:
            self.action = action
        self.location = location
        if location is None:            
            code = sys._getframe().f_back.f_code
            filename = code.co_filename
            lineno = sys._getframe().f_back.f_lineno
            funcname = code.co_name
            self.location = '{0} {1} line {2}'.format(filename, funcname, lineno)            
        if critical is True:
            self.critical = critical
        if error is not None:
            self.error = error
            if hasattr(error, 'critical') and error.critical is True:
                self.critical = True        
    
    @staticmethod
    def enc(ob): 
        dic = ob.__dict__.copy()
        if hasattr(ob, 'error') and ob.error is not None :
            tmp = ob.error
            while (isinstance(tmp, TrackError)):               
                tmp = tmp.error
            if  tmp is not None:
                if type(tmp) is type(Error()):
                    dic["error"] = json.loads(Error.enc(tmp))
                else:                    
                    if isinstance(tmp, Exception): 
                        if len(traceback.extract_tb(tmp.__traceback__))>0:
                            filename, lineno, funcname, text = traceback.extract_tb(tmp.__traceback__)[-1]
                            dic["error"] = json.loads(json.dumps({'description':str(tmp),'location':'{0} {1} line {2}'.format(filename, funcname, lineno)}))
                        else:
                            dic["error"] = json.loads(json.dumps({'description':str(tmp),'location':'unknown'}))
                    else:
                        pass                
        return json.dumps(dic, indent=4, default=(lambda ob:TypeError if not isinstance(ob, Exception) else ob))

    def _trace(ob, cache=[]):        
        if ob is not None:
            if hasattr(ob, 'location'):                
                cache.append(ob.location)                
            else:
                if len(traceback.extract_tb(ob.__traceback__)) > 0:
                    filename, lineno, funcname, text = traceback.extract_tb(ob.__traceback__)[-1]
                    location = '{0} {1} line {2}'.format(filename, funcname, lineno)
                else:
                    location = 'unknown'
                cache.append(location)               
            if hasattr(ob, 'error'):
                    Error._trace(ob.error, cache)

    def trace(self):
        cache = []
        Error._trace(self, cache)
        return cache
    
    def __str__(self):           
        text = Error.enc(self) 
        trace = self.trace()  
        msg = 'Error:\n{0}\nTrace:\n{1}'.format(str(text), str(trace))     
        return msg
    
class TrackError(Error):
    """
    TrackError is to be raised in all functions you want to trace the stack for

    It inherit from Error
    """    
    def __init__(self, error):
        super().__init__(error)                 
        code = sys._getframe().f_back.f_code
        filename = code.co_filename
        lineno = sys._getframe().f_back.f_lineno
        funcname = code.co_name       
        self.location = '{0} {1} line {2}'.format(filename, funcname, lineno) 

class NoCreditError(Error):
    """
    Means there is no credit remaining and the service cannot be provided

    It inherit from Error
    """    
    def __init__(self, description=None, action=None):
        super().__init__(error=None, description=description, action=action)                
        code = sys._getframe().f_back.f_code
        filename = code.co_filename
        lineno = sys._getframe().f_back.f_lineno
        funcname = code.co_name       
        self.location = '{0} {1} line {2}'.format(filename, funcname, lineno) 

class NoApiKeyError(Error):
    """
    Means the Api Key does not exist and the service cannot be provided

    It inherit from Error
    """    
    def __init__(self, description=None, action=None):
        super().__init__(error=None, description=description, action=action)                
        code = sys._getframe().f_back.f_code
        filename = code.co_filename
        lineno = sys._getframe().f_back.f_lineno
        funcname = code.co_name       
        self.location = '{0} {1} line {2}'.format(filename, funcname, lineno) 
