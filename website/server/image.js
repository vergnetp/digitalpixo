import helper from "../server";

export const get_remaining_credits = async (api_key) => {
  let data = { api_key: api_key };
  const res = await helper(
    "api/get_remaining_credits",
    data,
    "GET",
    false,
    true,
    false
  );
  return res;
};

export const document_request_translation = async (
  api_key,
  document,
  source_language = null,
  target_language = null,
  translation_model = null,
  delete_only = false,
  email_addresses = null,
  editable = false
) => {
  let data = { api_key: api_key, file: document };

  data["source_language"] = source_language;

  data["target_language"] = target_language;

  data["translation_model"] = translation_model;
  if (email_addresses) {
    data["email_addresses"] = email_addresses;
  }
  data["delete_only"] = delete_only;
  data["editable"] = editable;
  const res = await helper(
    "document/request_translation",
    data,
    "POST",
    false,
    false,
    true
  );
  return res;
};

export const document_get_translation = async (document_id) => {
  let data = { document_id: document_id };
  const res = await helper(
    "document/get_translation",
    data,
    "POST",
    false,
    true,
    false
  );
  return res;
};

export const document_convert_to_pdf = async (document) => {
  let data = { file: document };
  const res = await helper(
    "document/convert_to_pdf",
    data,
    "POST",
    false,
    false,
    true
  );
  return res;
};
