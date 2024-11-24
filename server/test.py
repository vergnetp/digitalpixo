import os

class TennisMatchSimulator:
    def __init__(self, edge=0.5):
        """
        Initialize the TennisMatchSimulator.
        Args:
            edge (float): Probability of winning a point (default: 0.50).
        """
        self.edge = edge
        self.details = []
        self.scores = []
        self.nb_matches = 0
        self.nb_matches_won = 0
        self.total_points = []
        self.total_points_won = []
        self.total_games = []
        self.total_games_won = []
        self.sep = '------------\n'

    def _random_point(self):
        """Simulates a single point with the given edge probability."""
        rnd = int.from_bytes(os.urandom(8), byteorder="big") / ((1 << 64) - 1)
        return self.edge >= rnd

    def _play_game(self, index=0):
        """Simulates a single game."""
        self.total_points.append(0)
        self.total_points_won.append(0)
        self.total_games.append(0)
        self.total_games_won.append(0)
        player_score, opponent_score = 0, 0
        score_sequence = ''

        while not ((player_score + opponent_score >= 4) and abs(player_score - opponent_score) >= 2):
            self.total_points[index] += 1
            if self._random_point():
                player_score += 1
                self.total_points_won[index] += 1
                score_sequence += 'W'
            else:
                opponent_score += 1
                score_sequence += 'L'

        self.total_games[index] += 1
        if player_score > opponent_score:
            self.total_games_won[index] += 1

        return player_score > opponent_score, score_sequence

    def _play_tiebreak(self, index=0):
        """Simulates a tiebreak."""
        player_score, opponent_score = 0, 0
        score_sequence = 'Tie - '

        while not ((player_score >= 7 or opponent_score >= 7) and abs(player_score - opponent_score) >= 2):
            if self._random_point():
                player_score += 1
                score_sequence += 'W'
            else:
                opponent_score += 1
                score_sequence += 'L'

        return player_score > opponent_score, score_sequence

    def _play_set(self, index=0):
        """Simulates a set."""
        self.details.append('')
        self.scores.append('')
        player_games, opponent_games = 0, 0

        while player_games < 6 and opponent_games < 6:
            won, score = self._play_game(index)
            if won:
                player_games += 1
            else:
                opponent_games += 1
            self.details[index] += f'{player_games}-{opponent_games} ({score})\n'            

        if abs(player_games - opponent_games) >= 2:   
            self.scores[index] += f'{player_games}-{opponent_games} '        
            return player_games > opponent_games

        # We are at 6-5 or 5-6
        won, score = self._play_game(index)
        if won:
            player_games += 1
        else:
            opponent_games += 1
        self.details[index] += f'{player_games}-{opponent_games} ({score})\n'        

        if abs(player_games - opponent_games) >= 2:  
            self.scores[index] += f'{player_games}-{opponent_games} '          
            return player_games > opponent_games

        # Play tiebreak if tied at 6-6
        won, score = self._play_tiebreak(index)
        if won:
            player_games += 1
        else:
            opponent_games += 1
        self.details[index] += f'{player_games}-{opponent_games} ({score})\n' 
        self.scores[index] += f'{player_games}-{opponent_games} '       
        return won

    def _play_match(self, index=0):
        """Simulates a match."""
        player_sets, opponent_sets = 0, 0
        self.nb_matches += 1

        while not ((player_sets + opponent_sets >= 2) and abs(player_sets - opponent_sets) >= 1):
            if self._play_set(index):
                player_sets += 1
            else:
                opponent_sets += 1

        match_won = player_sets > opponent_sets
        if match_won:
            self.nb_matches_won += 1
        return match_won

    def simulate(self, num_matches=3):
        """Simulates a series of matches."""
        for i in range(num_matches):
            match_won = self._play_match(i)         
            games_won_percentage = int(self.total_games_won[i] / self.total_games[i] * 100) if self.total_games[i] else 0
            points_won_percentage = int(self.total_points_won[i] / self.total_points[i] * 100) if self.total_points[i] else 0
            print(f'{"Victory" if match_won else "Loss   "} - {self.scores[i].ljust(10)} - '
                  f'{self.total_games_won[i]}/{self.total_games[i]} games won ({games_won_percentage}%) - '
                  f'{self.total_points_won[i]}/{self.total_points[i]} points won ({points_won_percentage}%)') 
        match_win_rate = int(self.nb_matches_won / self.nb_matches * 100) if self.nb_matches else 0
        print(f'{self.nb_matches_won:,}/{self.nb_matches:,} matches won ({match_win_rate}%)')
        print(f'{sum(self.total_games_won):,}/{sum(self.total_games):,} games won ({int(sum(self.total_games_won)/sum(self.total_games)*100)}%)')
        print(f'{sum(self.total_points_won):,}/{sum(self.total_points):,} points won ({int(sum(self.total_points_won)/sum(self.total_points)*100)}%)')

# Run the simulation
simulator = TennisMatchSimulator(edge=0.75)
simulator.simulate(num_matches=100)


input()


import os, sys,json
import webbrowser
import cv2
import base64, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont

import lib.generate
import lib.translate
import lib.utils as utils

#import app.admin
import app.logic
import app.logic.api_key
#import app.logic.payment
#import api.image.process as image
# put repo/server as the root for imports (assuming this file is in repo/server)
pth = os.path.dirname(os.path.realpath(__file__))
sys.path.append(pth)

#from lazydocs import MarkdownGenerator

import lib.email as emailer
import lib.log as logger
import lib.stripe as stripe
import lib.stripe.prices
import lib.stripe.products
import lib.stripe.checkout
import lib.stripe.customers
import lib.utils as utils
import lib.database as database
from lib.errors import Error, TrackError
import lib.translate as trans
import lib.encrypt


import lib.stripe as stripe

import requests
import lib.secrets

import lib.utils as utils


#import ai.fonts.prep
#import ai.fonts.predict
#import ai.fonts.font_only


def translate_content():
    languages = ["Afrikaans",	"Albanian",	"Amharic",	"Arabic",	"Assamese",	"Azerbaijani",	"Basque",	"Belarusian",	"Bengali",	"Bhojpuri",	"Bosnian",	"Bulgarian",	"Catalan",	"Cebuano",	"Chinese-Simplified",	"Chinese-Traditional",	"Croatian",	"Czech",	"Danish",	"Dutch",	"English",	"Esperanto",	"Estonian",	"Finnish",	"French",	"Galician",	"Georgian",	"German",	"Greek",	"Gujarati",	"Hebrew",	"Hindi",	"Hungarian",	"Icelandic",	"Indonesian",	"Irish",	"Italian",	"Japanese",	"Javanese",	"Kannada",	"Kazakh",	"Korean",	"Kurdish",	"Lao",	"Latin",	"Latvian",	"Lithuanian",	"Macedonian",	"Maithili",	"Malay",	"Malayalam",	"Maltese",	"Maori",	"Marathi",	"Mongolian",	"Nepali",	"Norwegian",	"Persian",	"Polish",	"Romanian",	"Russian",	"Sanskrit",	"Serbian",	"Slovak",	"Slovenian",	"Spanish",	"Swahili",	"Swedish",	"Tajik",	"Tamil",	"Telugu",	"Thai",	"Tigrinya",	"Turkish",	"Ukrainian",	"Urdu",	"Uyghur",	"Uzbek",	"Vietnamese",	"Welsh",	"Yiddish"]
    languages = ["French","German","Chinese-Simplified","Arabic","Croatian",	"Czech",	"Danish",	"Dutch","Finnish","Greek",	"Gujarati",	"Hebrew",	"Hindi",	"Hungarian",	"Icelandic",	"Indonesian","Italian",	"Japanese","Norwegian",	"Persian",	"Polish",	"Romanian",	"Russian","Spanish","Thai",		"Turkish"]
    content_path = utils.build_path(utils.get_root(), 'website', 'config', 'translations.json')

    # Open and load the translations.json file
    with open(content_path, 'r') as f:
        dico = json.load(f)

    for key, value in dico.items(): 
        english = value['English']
        for language in languages:
            if not language in dico[key]:
                try:            
                    translation = trans.translate_text(english, language)
                    if translate_content is not None:
                        dico[key][language] = translation
                except:
                    pass

        # Save the updated dictionary back to the translations.json file
        with open(content_path, 'w') as f:
            json.dump(dico, f, indent=4)




def test():    
    print(lib.encrypt.process_document(r'C:\Users\Phil\Documents\test.txt','mathilde'))
    #translate_content()
    return
    try:
        lib.generate.call_chatGpt("Part of 'This is an important letter. My address is 20 Aldren Road London.', translate the following in French: 'My address is 20 Aldren Road London'")
        print('2')
        openAiUrl = "https://api.openai.com/v1/chat/completions"
        res = requests.post(openAiUrl, 
        json=
        {
        "model": "gpt-3.5-turbo",
        "messages": [
        {
            "role": "system",
            "content": "Part of 'This is an important letter. My address is 20 Aldren Road London.', translate the following in French: 'My address is 20 Aldren Road London'"
        }      
        ]
        },
        headers = 
        {
            "Content-Type": "application/json", 
            "Authorization" : "Bearer {0}".format(lib.secrets.get_openAi_key())
        })
        if res.status_code == 200:
            json = res.json()
            print(json)
        else:        
            print(res.text)
    except Exception as e:
        print('Error:')
        print(e)

test()


print('DONE')

def test_ppt():
    target_dir = 'C:\\Users\\Phil\\Downloads'
    ppt_file = f'{target_dir}\\test.xlsx'
    xml_file = f'{target_dir}\\test.xml'   
    trans.translate_document(ppt_file, ppt_file, 'Russian')

# INPUT/OUTPUT PATH
test_file_paths = [
    r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.pdf""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.docx""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.txt""",
 r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.xml""",
r"""C:\Users\vergn\Desktop\DigitalPixo\trunk\server\resources\files\temp\test.html"""]

test_language = 'French'
for test_file_path in test_file_paths:
    pass
    #trans.translate_document(test_file_path, '', test_language)

def detect_text(path):
    """Detects text in the file."""
    from google.cloud import vision

    client = vision.ImageAnnotatorClient()

    with open(path, "rb") as image_file:
        content = image_file.read()

    image = vision.Image(content=content)

    response = client.text_detection(image=image)
    texts = response.text_annotations
    print("Texts:")

    for text in texts:
        print(f'\n"{text.description}"')

        vertices = [
            f"({vertex.x},{vertex.y})" for vertex in text.bounding_poly.vertices
        ]

        print("bounds: {}".format(",".join(vertices)))

    if response.error.message:
        raise Exception(
            "{}\nFor more info on error messages, check: "
            "https://cloud.google.com/apis/design/errors".format(response.error.message)
        )

def test_image():
    import cv2
    import lib.image.process as im
    o_img=im.read('trunk/server/api/image/red.jpg')  
    o_img=cv2.cvtColor(o_img, cv2.COLOR_BGR2RGB)  
    img = cv2.cvtColor(o_img, cv2.COLOR_BGR2GRAY)
    (_, bw_img) = cv2.threshold(img, 127, 255, cv2.THRESH_BINARY)
    pimg=Image.fromarray(bw_img)   
    pixels = list(pimg.getdata())    
    for i in range(len(pixels)):
        if pixels[i]==0:
            break 
    pimg = Image.fromarray(o_img)
    pixels = list(pimg.getdata())
    text_colour = pixels[i]    
    print(text_colour)
   




def add_module_api(modules):
    generator = ''#MarkdownGenerator()
    doc = ''
    for module in modules:
        doc += generator.import2md(module)
    module = modules[0]
    parent = utils.get_file_parent_folder(module.__file__)
    readme = utils.build_path(parent,'readme.md')
    with open(readme, 'r') as f:
        before = f.read()
        tokens = before.split('# API\n')
        after = '# API\n'.join([tokens[0], doc])
    with open(readme, 'w') as f:
        f.write(after)

#add_module_api([lib.stripe.products, lib.stripe.prices, lib.stripe.checkout, lib.stripe.customers])

def get_data():
    try:
        try:
            f=open('my database','r')
        except Exception as e:
            raise Error(e, description='Connection to "my database" failed',action='check inner exception')
        return f.read()
    except Exception as e:
        raise TrackError(e)

def pass_through():
    try:
        return get_data()
    except Exception as e:
        raise TrackError(e)

def appli():
    try:
        data = pass_through()
    except Exception as e:
        raise Error(e, description='could not get data from database', action='cancel the order', critical=True)

def api():
    try:
        appli()
    except Exception as e:
        raise Error(e, description='Internal Error', action='Please try again later')


def run():       
    try:
        test()
        return
        #api()   
                       
        status = app.admin.check_systems()
        if status is True:
            DEBUG_LEVEL.info('Systems are all up and running.')
            app.admin.delete_app()
            app.admin.prepare_app(True)
        else:
            DEBUG_LEVEL.info('Cannot launch the app as all systems are not up and running.')
        return 
        (order_url, order_id) = app.logic.payment.create_checkout('Business Pack')
        webbrowser.open(order_url)    
        import time   
        time.sleep(10)
        is_paid =  False
        while not is_paid:
            try:
                order = app.logic.payment.finalize_order(order_id, app.logic.api_key.process_order)
                is_paid =  True
                print('{0} successfully paid'.format(order.get('customer','unknown customer')))
            except:
                time.sleep(10)
                pass
        print('THE END')
    except Exception as e:        
        print(e)
        

run()

print('Bye!')