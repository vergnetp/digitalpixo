from PIL import Image, ImageDraw, ImageFont
import os

# Define a function to check if a font supports a particular character
def is_supported_char(font, char):
    """Check if the font supports a particular character."""
    mask = font.getmask(char)
    return sum(mask.getbbox() or (0,)) > 0  # Check if character has non-zero bounding box

# Function to generate text images
def generate_text_image(text, script_name, file_name, font_path, font_size=64, image_size=(200, 200), output_folder='output_images'):
    font = ImageFont.truetype(font_path, font_size)
    if is_supported_char(font, text):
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
        if not os.path.exists(output_folder):
            os.makedirs(output_folder)

        output_file = os.path.join(output_folder, f"{script_name}_{file_name}.png")
        image.save(output_file)
        print(f"Saved: {output_file}")
    else:
        print(f'The font {font.getname()} does not support: {text}')

# Characters for multiple scripts
script_data = {
    'Latin': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
    'Arabic': 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي٠١٢٣٤٥٦٧٨٩',
    'Cyrillic': 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя',
    'Greek': 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψω',
    'Devanagari': 'अआइईउऊऋऌएऐओऔअंअःकखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह',
    'Chinese': '的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学好',
    'Japanese': 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん',
    'Hebrew': 'אבגדהוזחטיכלמנסעפצקרשת',
    'Korean': 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ가나다라마바사아자차카타파하',
    'Thai': 'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮ',
    'Tamil': 'அஆஇஈஉஊஎஏஐஒஓஔகஙசஞடணதநபமயரலவழளறன',
    'Bengali': 'অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহ',
    'Telugu': 'అఆఇఈఉఊఋఎఏఐఒఓకఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరలవశషసహ',
    'Gujarati': 'અઆઇઈઉઊઋએઐઓઔકખગઘઙચછજઝઞટઠડઢણતથદધનપફબભમયરલવશષસહ',
    'Kannada': 'ಅಆಇಈಉಊಋಎಏಐಒಓಕಖಗಘಙಚಛಜಝಞಟಠಡಢಣತಥದಧನಪಫಬಭಮಯರಲವಶಷಸಹ',
    'Malayalam': 'അആഇഈഉഊഋഎഏഐഒഓകഖഗഘങചഛജഝഞടഠഡഢണതഥദധനപഫബഭമയരലവശഷസഹ',
    'Gurmukhi': 'ਅਆਇਈਉਊਏਐਓਔਕਖਗਘਙਚਛਜਝਟਠਡਢਣਤਥਦਧਨਪਫਬਭਮਯਰਲਵਸ਼ਸਹ',
    'Georgian': 'აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ'
}

script_data2 = {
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

    for script_name, chars in script_data.items():  
        # Generate images for each character
        for char in chars:
            codepoint = ord(char)
            generate_text_image(char, script_name, codepoint, font_path, font_size=font_size, image_size=image_size, output_folder=output_folder)
        
        # Generate sample words for relevant scripts
        sample_word = script_data2[script_name]
        generate_text_image(sample_word, script_name, 'sample', font_path, font_size=font_size, image_size=image_size, output_folder=output_folder)

# Usage example
import lib.utils as utils
font = 'NotoSansArabic'
font_dir = utils.build_path(utils.get_root(), 'server', 'resources', 'files', 'fonts')
font_path = utils.build_path(font_dir, f'{font}.ttf')
output_dir = utils.build_path(font_dir, 'dataset', font)
generate_script_images(font_path, output_dir)
