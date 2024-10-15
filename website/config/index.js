export const TRANSLATION_MODELS = [
  { serverName: "google", browserName: "Google" },
  { serverName: "deepl", browserName: "DeepL" },
]; // {serverName:'openai',browserName:'ChatGPT'}
export const POLL_LATENCY =
  process.env.NEXT_PUBLIC_APP_ENV == "prod" ? 1000 : 2000;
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
export const FILE_FORMATS = ALL_FORMATS;
export const FILE_MAX_SIZE = 5;
export const SHOW_MODELS = false;
