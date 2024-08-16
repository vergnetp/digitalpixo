import lib.utils.path as path
import json

def get_language_details(lang='English'):
    json_file = path.build_path(path.get_repo(), 'config', 'languages.json')
    with open(json_file,'r') as f:
        txt = f.read()        
        js=json.loads(txt)       
        data=js['data']
        for l in data:
            if l['language'] == lang:
                return l
