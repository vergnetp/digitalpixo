import helper from "../server";

export const upload = async (file) => {
  let data = { uploaded_file: file, api_key: "hello" };
  console.log("todel", data);
  const res = helper("upload", data, "POST", false, true);
  return res;
};

export const document_request_translation = async (
  api_key,
  document,
  source_language = null,
  target_language = null,
  translation_model = null,
  delete_only = false
) => {
  let data = { api_key: api_key, file: document };
  if (source_language) {
    data["source_language"] = source_language;
  }
  if (target_language) {
    data["target_language"] = target_language;
  }
  if (translation_model) {
    data["translation_model"] = translation_model;
  }
  data["delete_only"] = delete_only;
  const res = helper(
    "document/request_translation",
    data,
    "POST",
    false,
    false,
    true
  );
  return res;
};

export const document_get_translation = (document_id) => {
  let data = { document_id: document_id };
  const res = helper(
    "document/get_translation",
    data,
    "POST",
    false,
    true,
    false
  );
  return res;
};
