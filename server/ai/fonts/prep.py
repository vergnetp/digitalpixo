from PIL import Image, ImageDraw, ImageFont
import os
from fontTools.ttLib import TTFont

def get_font_style(file_path):
    font = TTFont(file_path)
    name_table = font['name']
    
    font_name = ''
    font_subfamily = ''

    for record in name_table.names:
        # Font Family (nameID 1) and Font Subfamily (nameID 2)
        if record.nameID == 1:  # Font Family
            if b'\x00' in record.string:
                font_name = record.string.decode('utf-16-be').strip()
            else:
                font_name = record.string.decode('utf-8').strip()
        if record.nameID == 2:  # Font Subfamily (e.g., Bold, Italic, etc.)
            if b'\x00' in record.string:
                font_subfamily = record.string.decode('utf-16-be').strip()
            else:
                font_subfamily = record.string.decode('utf-8').strip()
        
    print(f'Font Name: {font_name}')
    print(f'Font Style: {font_subfamily}')
    return font_name, font_subfamily


def check_fs_selection(file_path):
    font = TTFont(file_path)
    os2_table = font['OS/2']
    fs_selection = os2_table.fsSelection
    
    # Bit 0: Italic
    # Bit 5: Bold
    is_italic = fs_selection & 1 != 0
    is_bold = fs_selection & (1 << 5) != 0
    print(f'Bold: {is_bold}, Italic: {is_italic}')
    return is_bold, is_italic



# Define a function to check if a font supports a particular character
def is_supported_char(font, char):
    """Check if the font supports a particular character."""
    mask = font.getmask(char)
    return sum(mask.getbbox() or (0,)) > 0  # Check if character has non-zero bounding box

# Function to generate text images
def generate_text_image(text, script_name, file_name, font_path, font_size=64, image_size=(200, 200), output_folder='output_images'):
    '''
    Generate a picture of it as "{output_folder}/{font_file_name}/{script_name}_{file_name}.png"
    '''
    font_name, ext = os.path.splitext(os.path.basename(font_path))
    font = ImageFont.truetype(font_path, font_size)    
    image = Image.new('RGB', image_size, 'white')
    draw = ImageDraw.Draw(image)

    # Calculate text size and position it centrally
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    position = ((image_size[0] - text_width) // 2, (image_size[1] - text_height) // 2)

    # Draw the text
    draw.text(position, text, font=font, fill='black')

    # Save the image   
    output_dir = utils.build_path(output_folder,  font_name)  
    if not os.path.exists(output_folder):
        os.makedirs(output_folder)
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)

    output_file = utils.build_path(output_dir, f"{script_name}_{file_name}.png")
    image.save(output_file)
    print(f"Saved: {output_file}")
    

# Characters for multiple scripts
script_main = {
    'Latin': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    'Cyrillic': 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя',
    'Greek': 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω', 
}

script_india = {
    'Devanagari': 'अआइईउऊऋऌएऐओऔअंअःकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह', 
    'Tamil': 'அஆஇஈஉஊஎஏஐஒஓஔகஙசஞடணதநபமயரலவழளறன',
    'Bengali': 'অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ',
    'Telugu': 'అఆఇఈఉఊఋఎఏఐఒఓకఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరలవశషసహ',
    'Gujarati': 'અઆઇઈઉઊઋએઐઓઔકખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલવશષસહ',
    'Kannada': 'ಅಆಇಈಉಊಋಎಏಐಒಓಕಖಗಘಙಚಛಜಝಞಟಠಡಢಣತಥದಧನಪಫಬಭಮಯರಲವಶಷಸಹ',
    'Malayalam': 'അആഇഈഉഊഋഎഏഐഒഓകഖഗഘങചഛജഝഞടഠഡഢണതഥദധനപഫബഭമയരലവശഷസഹ',
    'Gurmukhi': 'ਅਆਇਈਉਊਏਐਓਔਕਖਗਘਙਚਛਜਝਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਯਰਲਵਸ਼ਸਹ'
}

script_asia = {
    'Chinese': '的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学好',
    'Japanese': 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
    'Korean': 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ가나다라마바사아자차카타파하',
    'Thai': 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮ',
}

script_arabia = {
    'Arabic': 'أ ب ج د غ ج ك ل م ن و ق ر س ت و ف س س',
    'Hebrew': 'אבגדהוזחטיכלמנסעפצקרשת',
}

script_fox = {
    'Latin': 'The quick brown fox jumps over the lazy dog',
    'Greek': 'Η γρήγορη καφέ αλεπού πηδάει πάνω από τον τεμπέλη σκύλο',
    'Cyrillic': 'Ленивая собака прыгает через коричневую быструю лису',
    'Arabic': 'الثعلب البني السريع يقفز فوق الكلب الكسول',
    'Hebrew': 'הכלב העצלן קופץ מעל השועל החום המהיר',
    'Chinese': '敏捷的棕色狐狸跳过懒狗',
    'Devanagari': 'तेज़ भूरे रंग की गिलहरी आलसी कुत्ते पर कूदती है',
    'Bengali': 'ফ্যাকাশে বাদামী শিয়ালটি অলস কুকুরের উপর ঝাঁপিয়ে পড়ে',
    'Gurmukhi': 'ਤੇਜ਼ ਭੂਰੇ ਲੂਮੜੀ ਸੁਸਤ ਕੁੱਤੇ ਉੱਤੇ ਛਲਾਂਗ ਮਾਰਦੀ ਹੈ।',
    'Gujarati': 'ઝૂંપડું પીળા કૂતરાના ઉપર જલદી જલકાતી વાંસડી',
    'Tamil': 'விரைவான பழுப்பு வானவிலங்கு அலச வாய் ஏற்றுகிறது',
    'Telugu': 'తక్కువ పొడవైన కుక్కపై చలువ కుక్క కూచుతంది',
    'Kannada': 'ಊರಿಯ ಶೀಟ ಇಳೆಯ ಕುರ್ಚಿಯಲ್ಲಿ ಕುಳಿತುಕೊಳ್ಳುತ್ತದೆ',
    'Malayalam': 'വേഗമുള്ള തവളാ ആന കഴുകന്‍ കുതിക്കുന്നു',
    'Thai': 'สุนัขตัวขี้เกียจกระโดดข้ามสุนัขสีน้ำตาลเร็ว',
    'Georgian': 'ტყუპი ყავისფერი მელა, შენიშვნაში მოძრაობს',
    'Korean': '재빠른 갈색 여우가 게으른 개를 넘는다',
    'Japanese': '素早い茶色の狐が怠け者の犬を飛び越える'
}

# Function to generate images for all characters in all scripts
def generate_script_images(font_path, output_folder='output_images', font_size=64, image_size=(200, 200)):   
    if not os.path.exists(output_folder):
        os.makedirs(output_folder)

    scripts = {**script_main, **script_asia, **script_arabia, **script_india}
    for script_name, chars in scripts.items():  
        # Generate images for each character
        supported = False
        for char in chars:
            codepoint = ord(char)
            if is_supported(font_path, char):
                supported = True
                generate_text_image(char, script_name, codepoint, font_path, font_size=font_size, image_size=image_size, output_folder=output_folder)
        
        if supported:
            pass
            # Generate sample words for relevant scripts
            #sample_word = script_fox[script_name]
            #generate_text_image(sample_word, script_name, sample_word, font_path, font_size=16, image_size=(500,200), output_folder=output_folder)

def is_supported(font_path, character):
    """
    Checks if a given character is supported by the font specified by font_path.
    
    Args:
        font_path (str): The path to the .ttf font file.
        character (str): The character to check for support in the font.
        
    Returns:
        bool: True if the character is supported, False otherwise.
    """
    char_code = ord(character)
    with TTFont(font_path) as font:
        cmap = font.getBestCmap()
        return char_code in cmap
    
    
import os
import shutil
import lib.utils as utils

def is_short_listed(font_file_name, short_list=None, short_list_path=None):
    """
    Checks if the given font file name matches any candidate in the short list.
    Excludes intermediate or compound styles like 'Semibold', 'Black', etc., but allows 'Regular', 'Bold', 'Italic'.
    
    Args:
        font_file_name (str): The font file name (e.g., "NotoSans-Regular.ttf").
        short_list (list): List of font name candidates to match against.
        short_list_path (str): Path to a text file containing the short list, one candidate per line.
        
    Returns:
        bool: True if the font file is shortlisted, False otherwise.
    """
    allowed_styles = ['regular', 'bold', 'italic']
    
    disallowed_styles = [
        'black', 'extrabold', 'semibold', 'light', 'medium', 'thin', 'ultralight', 'heavy',
        'bolditalic', 'italicbold', 'boldoblique', 'obliquebold', 'extrablack', 'semilight', 'extralight'
    ]

    if short_list_path is not None:
        with open(short_list_path, 'r') as f:
            short_list = [line.strip() for line in f.readlines()]

    for candidate in short_list:
        if font_file_name.startswith(candidate):
            if '-' in font_file_name:
                style_part = font_file_name.split('-')[-1].lower()
                if any(style in style_part for style in disallowed_styles):
                    return False
                if any(style in style_part for style in allowed_styles):
                    return True
            else:
                return True
    return False


# Short list of fonts
short_list = ['NotoSans', 'NotoSerif', 'NotoSansArabic', 'NotoSansDevanagari', 'NotoSansBengali',
              'NotoSansGurmukhi', 'NotoSansGujarati', 'NotoSansKannada', 'NotoSansMalayalam',
              'NotoSansTamil', 'NotoSansTelugu', 'NotoSansThai', 'NotoSansHebrew', 
              'NotoSansGeorgian', 'NotoSansCyrillic', 'NotoSansHan', 'Roboto', 'RobotoCondensed', 
              'OpenSans', 'Lato', 'Ubuntu', 'SourceSansPro', 'DroidSans', 'DroidSerif', 'Bitter', 
              'PlayfairDisplay', 'Merriweather', 'PTSans', 'PTSerif', 'LibreBaskerville', 
              'Quicksand', 'Raleway', 'Poppins', 'Montserrat', 'FiraSans', 'Dosis', 'Arvo', 
              'Anton', 'Cinzel', 'ArchivoBlack', 'CinzelDecorative', 'Sora', 'Satisfy', 
              'VarelaRound', 'Cairo', 'Karla', 'Khand', 'Srisakdi', 'Rakkas', 'Sarabun']



def import_fonts():
    # Directory containing the fonts and destination directory
    font_directory = r'C:\Users\Phil\Downloads\fonts-main\fonts-main'
    target_dir = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts')
    short_list_path = utils.build_path(target_dir, 'list.txt')

    font_paths = []
    # Walk through the directory and find .ttf or .otf files
    for root, dirs, files in os.walk(font_directory):
        for file in files:
            if (file.endswith('.ttf') or file.endswith('.otf')) and is_short_listed(file, None, short_list_path):
                source_path = os.path.join(root, file)  # Correctly join root and file name
                font_paths.append(source_path)

    # Copy selected font files to the target directory
    for source_path in font_paths:
        destination_path = os.path.join(target_dir, os.path.basename(source_path))  # Copy to font_dir with original filename
        shutil.copy(source_path, destination_path)
        print(f"Copied {source_path} to {destination_path}")

def generate_fonts_images():
    fonts_dir = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts')
    target_dir = utils.build_path(fonts_dir, 'dataset')  

    # Loop through all files in the folder
    for filename in os.listdir(fonts_dir): 
        #filename='DejaVuSans.ttf'  
        if (filename.endswith('.ttf') or filename.endswith('.otf')):
            font_path = os.path.join(fonts_dir, filename)       
            generate_script_images(font_path, target_dir)
        #return                     

#import_fonts()   
generate_fonts_images()


""" font_prediction = forecast_font(line_pic)
if is_supported(target_lagnuage, font_prediction ):
    draw_translated_line(translation, font_prediction)
else:
    draw_translated_line(translation, None) """
