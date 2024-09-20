import time
import inspect
import threading
import lib.log as logger

lock = threading.Lock()
cache = {}

def profiled_function(is_entry: bool=False):
    """Decorator factory that profiles method execution time with a custom log level."""
    def decorator(method):
        def wrapper(self, *args, **kwargs):
            
            found = False
            key = None
      
            global cache

            filename = inspect.getfile(method)  
            id = f"{filename.split('server')[-1]} {method.__name__}"                    

            if is_entry:
                lock.acquire()
                cache[id] = {}
                lock.release()
                found = True
                key = id
            else:
                stack = inspect.stack()
                for frame in stack: 
                    frame_info = frame.frame
                    key = f"{frame_info.f_code.co_filename.split('server')[-1]} {frame_info.f_code.co_name}"
                    #print(f'{key} vs {cache.keys()}')
                    if key in cache.keys():
                        found = True
                        break                  
              
            if not found:
                return method(self, *args, **kwargs) 
                
            start_time = time.time()          
            try:               
                result = method(self, *args, **kwargs)
                return result
            except Exception as e:
                raise e
            finally:
                end_time = time.time()
                lock.acquire()
                if cache[key].get(id, None) is None:
                    cache[key][id] = {'run_time': 0, 'nb_calls': 0}                
                cache[key][id]['run_time'] += end_time - start_time
                cache[key][id]['nb_calls'] +=  1  
                lock.release()
                          
                if is_entry:      
                    print('=======')             
                    logger.profile(str(cache[key]))                    
        return wrapper
    return decorator


class Pofiler():
    def __init__(self):
        self._time=time.time()

    def start_profiling(self):
        self._time=time.time()

    def report(self, msg: str='Elapsed time'):
        res = f'{msg}: {self.get_elapsed_time()} ms'        
        return res
    
    def get_elapsed_time(self):
        elapsed_time = (time.time() - self._time)*1000
        self.start_profiling()
        return elapsed_time