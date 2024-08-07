from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service as ChromeService
from selenium.webdriver.common.keys import Keys
from webdriver_manager.chrome import ChromeDriverManager
import time, os

def log(msg):
    print(msg)

def run():
    log('This tool is going to process a csv file, searching for the title of each person on LinkedIn.')
    log('It will use the Name and Company data, if available (e.g. Bob Dylan IBM), to identify the person on LinkedIn.')
    log('If not available, it will try and infer this data from the Email column (assuming the email follow a bob.xx.dylan@ibm.com pattern).')
    log('\n')
    output_file = "output.csv"
    input_file = input("Please give the file name you want to process (defaults to users.csv):")
    if input_file == '':
        input_file = 'users.csv'
    if not os.path.exists(input_file):
        log('No such file: {0}'.format(input_file))
        return

    if input_file == output_file:
        output_file = output_file.replace('.csv', '2.csv')

    username = input('Please enter your LinkedIn username:')
    password = input('Please enter your LinkedIn password:')
    driver =login(username, password)

def login(username, password):
    log("Opening a browser...")
    options = webdriver.ChromeOptions()
    #options.add_argument('headless')
    options.add_argument('window-size=1x1')
    options.add_argument("disable-gpu")
    driver = webdriver.Chrome(service=ChromeService(ChromeDriverManager().install()),options=options)
    driver.minimize_window()   
    driver.get("https://LinkedIn.com/login")

    log("Loging in...")
    username_field = driver.find_element(By.ID ,'username')
    password_field = driver.find_element(By.ID, 'password')
    login_button = driver.find_element(By.CLASS_NAME, 'btn__primary--large')

    username_field.send_keys(username)
    password_field.send_keys(password)
    login_button.click()
    return driver

    def get_search(driver):
        try:
            search = driver.find_element(By.CLASS_NAME, 'search-global-typeahead__input')
            return search
        except:
            log('Please check your username and password, or please try and solve LinkedIn puzzle...')
            driver.maximize_window()
            return None

    for _ in range(3):
        search = get_search(driver)
        if search is None:
            time.sleep(10)
        else:
            driver.minimize_window() 
            break

    if search is None:
        log('Cannot find the search bar in LinkedIn.')
        log("Was there any catchpa or other puzzle asking you to prove you're human? Please try again and solve them.")
        log('Or Maybe LinkedIn changed their source code and this tool need to be adapted accordingly.')
        return
    
    email_index = None
    name_index = None
    company_index = None
    title_index = None

    def clean_cell(cell):
        return str(cell).replace('\n', '')

    cache = []
    with open(input_file,"r") as f:
        rows = f.readlines()

        # Process header:
        header = rows[0]
        cells = header.split(',')
        for i in range(len(cells)):
            cells[i] = clean_cell(cells[i])
            cell = cells[i]
            if cell.capitalize() == 'Email':
                email_index = i
            if cell.capitalize() == 'Name':
                name_index = i
            if cell.capitalize() == 'Comapny':
                company_index = i
            if cell.capitalize() == 'Title':
                title_index = i
        if email_index is None and name_index is None:
            log('There is no Email nor Name column in {0}, so aborting.'.format(input_file))
            return
        header = ','.join(cells)  
        if name_index is None:
            header = "{0},Name".format(header)
        if company_index is None:
            header = "{0},Company".format(header)
        if title_index is None:
            header = "{0},Title".format(header)
        cache.append(header)

        # Process the data:
        for row in rows[1:]:
            used_name_index = name_index
            used_company_index = company_index
            used_title_index = title_index
            cells = row.split(',')
            email = (cells[email_index])
            log('Processing {0}...'.format(email))
            tokens = email.split('@')
            for i in range(len(cells)):
                cells[i] = clean_cell(cells[i])
            if name_index is None:
                sub_tokens = str(tokens[0]).split('.')
                name = "{0} {1}".format(sub_tokens[0], sub_tokens[-1])
                cells.append(name)
                used_name_index = len(cells) - 1
            if company_index is None:
                company = tokens[1].split('.')[0]
                cells.append(company)
                used_company_index = len(cells) - 1
            if title_index is None:
                cells.append('')
                used_title_index = len(cells) - 1
            log(cells)
            try:
                keywords = "{0} {1}".format(cells[used_name_index], cells[used_company_index])
                log('Searching for {0}...'.format(keywords))
                search.clear()
                search.send_keys(keywords)
                search.send_keys(Keys.RETURN)
                log("Searching for the title...")
                i = 1 
                not_found = True
                while(i<10 and not_found):
                    i += 1
                    try:
                        title = driver.find_element(By.CLASS_NAME, "entity-result__primary-subtitle")# t-14 t-black t-normal")
                        log("Title: {0}".format(title.text))
                        cells[used_title_index] = title.text
                        not_found = False
                    except:
                        pass
                if not_found:
                    cells[used_title_index] = 'NOT FOUND'
                log("\n")
            except Exception as e:
                cells[used_title_index] = "ERROR: {0}".format(str(e))
            cache.append(','.join(cells))

    def dump(cache):
        try:
            with open(output_file,"w") as f:
                f.writelines("%s\n" % l for l in cache)
                return True
        except:
            log('Cannot save the results to {0}. Maybe is it open already? Please check and close if needed.'.format(output_file))
        return False

    if not dump(cache):
        input('Please press any key to try again:')
        if not dump(cache):
            log('\n')
            log('Sorry cannot save the results for some reason.')
            log('\n')
            log('Please copy the results from here:')
            log('\n'.join(cache))

