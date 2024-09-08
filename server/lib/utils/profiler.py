import time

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