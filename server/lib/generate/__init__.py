import requests
import lib.secrets as secrets
from lib.log import log

OpenAiKey = secrets.get_openAi_key()
OpenAiModel = "gpt-3.5-turbo-16k"

def call_chatGpt(message, logLevel=2):
    log('*** Calling ChatGPT, asking: {0}'.format(message), logLevel)
    openAiUrl = "https://api.openai.com/v1/chat/completions"
    res = requests.post(openAiUrl, 
    json=
    {
    "model": OpenAiModel,
    "messages": [
      {
        "role": "system",
        "content": message
      }      
    ]
  },
  headers = 
  {
    "Content-Type": "application/json", 
    "Authorization" : "Bearer {0}".format(OpenAiKey)
    })
    if res.status_code == 200:
        json = res.json()
        try:
            output = str(json["choices"][0]["message"]["content"])
            log('*** Calling ChatGPT, output: {0}'.format(output), logLevel)
            return output
        except Exception as e:
            raise Exception("*** Error in ChatGPT, the call worked but the result is in the expected format. More details: {0}".format(str(e)))
    else:        
        raise Exception("*** Error in ChatGPT, the call did NOT work. More details: {0}".format(res.text))

