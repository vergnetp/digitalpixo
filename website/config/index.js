//---------------WHAT TRANSLATION MODELS TO OFFER------
export const TRANSLATION_MODELS = [
  { serverName: "google", browserName: "Google" },
  { serverName: "deepl", browserName: "DeepL" },
]; // {serverName:'openai',browserName:'ChatGPT'}
export const SHOW_MODELS = false; // wether to offer Deepl, Google etc as translation options
//--------------------------------------------

// -----------FILES TO TRANSLATE---------------
const ALL_FORMATS = [
  "jpg",
  "jpeg",
  "png",
  "gif",
  "tiff",
  "bmp",
  "pdf",
  "docx",
  "pptx",
  "xlsx",
  "xml",
  "html",
  "txt",
];
const LIMITED_FORMATS = ["jpg", "jpeg", "png", "gif", "tiff", "bmp"];

export const FILE_FORMATS = ALL_FORMATS; // ALL_FORMATS or LIMITED_FORMATS
export const FILE_MAX_SIZE = 5; // max size (in MB) of each file (note that Google OCR api has a 20MB limit on pictures)
//---------------------------------------------

//----------SERVER POLLING---------------------
export const POLL_LATENCY =
  process.env.NEXT_PUBLIC_APP_ENV == "prod" ? 1000 : 2000;
//---------------------------------------------

//--------USER EXPERIENCE----------------------
export const userFriendly = true; // wether we want user to access functionalities as easily as possible (or if we want to defend against abuse)
//---------------------------------------------

//----------WEBSITE HEDLINES--------------------
export const title = "Fast and Easy Batch Document & Image Translation Online"; // The website main title
export const description =
  "Automate translations with DigitalPixo batch tool. Translate images, PDFs, Word, XML, and HTML files efficiently, while preserving the original formatting."; // The website main description
//---------------------------------------------
