//import io from 'socket.io-client';
export * from "./useFunction";
export * from "./image";

export const SERVER_DEV_DOMAIN = "http://localhost:1000";
export const SERVER_UAT_DOMAIN = "https://uat.api.digitalpixo.com";
export const SERVER_PROD_DOMAIN = "https://api.digitalpixo.com";

export const WEB_DEV_DOMAIN = "http://localhost:3000";
export const WEB_UAT_DOMAIN = "https://uat.digitalpixo.com";
export const WEB_PROD_DOMAIN = "https://digitalpixo.com";

export const get_env = () => {
  if (process.env.NEXT_PUBLIC_APP_ENV) {
    return process.env.NEXT_PUBLIC_APP_ENV;
  } else {
    return "dev";
  }
};

export const get_server_domain = () => {
  let env = get_env();
  switch (env) {
    case "prod":
      return SERVER_PROD_DOMAIN;
    case "uat":
      return SERVER_UAT_DOMAIN;
    default:
      return SERVER_DEV_DOMAIN;
  }
};

export const get_website_domain = () => {
  let env = get_env();
  switch (env) {
    case "prod":
      return WEB_PROD_DOMAIN;
    case "uat":
      return WEB_UAT_DOMAIN;
    default:
      return WEB_DEV_DOMAIN;
  }
};

export const get_admin_token = () => {
  return process.env.NEXT_PUBLIC_APP_ADMIN_TOKEN?.trim();
};

async function getClientIP() {
  try {
    const response = await fetch("https://api.ipify.org?format=json");
    const data = await response.json();
    return data.ip;
  } catch (error) {
    console.error("Error fetching IP address:", error);
    return null;
  }
}

var exampleSocket;

function connect() {
  const ws_url = get_server_domain().replace("http", "ws") + "image/ws";
  console.log(ws_url);
  exampleSocket = new WebSocket(ws_url);
  exampleSocket.onopen = function (event) {
    console.log("/!\\ Connexion serveur");
  };
  exampleSocket.onerror = function (event) {
    console.log(event);
  };
  exampleSocket.onmessage = function (event) {
    console.log(event.data);
  };
  exampleSocket.onclose = function (event) {
    console.log("/!\\ Déconnexion serveur");
  };
}
//connect()

const buildURI = (baseUrl, params) => {
  const queryString = Object.keys(params)
    .map(
      (key) => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`
    )
    .join("&");
  return `${baseUrl}?${queryString}`;
};

/**
 * Call the api via fetch.
 * @param {string} api Example 'document/upload'.
 * @param {object} data Example {name:'John'}.
 * @param {string} method 'POST' or 'GET'. Default to 'POST'.
 * @param {bool} useJson Wether to stringify data and send it as json. Default to true.
 * @param {bool} useUri Wether to add the data in the url. Default to false.
 * @param {bool} useForm Wether to convert the data object to a formData (e.g. when there is a file). Default to false.
 * @returns json or text or {status: "done", result: file/blob} (calling function needs to know what to expect)
 *
 * Exceptions:
 * 1. "Error 1: Network problems.": if the fetch itself failed (e.g. no internet, server down, api does not exist)
 * 2. "Error 2: Cannot process Server results.": if the fetch returned a response that could not be converted in json, text nor blob
 * 3. "Error 3: Problems with the api inputs": if the data sent to the server are incomplete or of the wrong type. Will return a list of such cases
 * 4. "Error 4: Server Internal Error": if the fetch worked and the server notified of some internal error. If the json response has a "detail" field, this is used in place (e.g. message for user to buy some credits)
 * 5. "Error 5: Server Internal Error": if the fetch worked and the server notified of some internal error, but not json returned
 * 6. "Error 6: Server Internal Error": if the fetch returned a valid json but the status_code field exits and is not 200. If the json response has a "detail" field, this is used in place (e.g. message for user to buy some credits)
 */
const helper = async (
  api,
  data = null,
  method = "POST",
  useJson = true,
  useUri = false,
  useForm = false
) => {
  const clientIP = await getClientIP();
  let domain = get_server_domain() + "/";
  if (api.charAt(0) === "/") {
    api = api.substring(1);
  }
  let res = null;
  try {
    if (!useUri && !useJson & !useForm) {
      useJson = true;
    }
    if (method == "GET") {
      useUri = true;
      useJson = false;
      useForm = false;
    }
    if (useUri) {
      let uri = null;
      try {
        uri = buildURI(domain + api, data);
      } catch (e) {
        console.error("uri error", e);
      }
      res = await fetch(uri, { method: method, headers: { ip: clientIP } });
    }
    if (useJson == true) {
      res = await fetch(domain + api, {
        method: method,
        body: data && JSON.stringify(data),
        headers: {
          "Content-Type": "application/json",
          ip: clientIP,
          "user-agent": navigator.userAgent,
          origin: document.location.origin,
        },
      });
    }
    if (useForm) {
      const formData = new FormData();
      for (var key of Object.keys(data)) {
        formData.append(key, data[key]);
      }
      res = await fetch(domain + api, {
        method: method,
        body: formData,
        headers: {
          ip: clientIP,
          "user-agent": navigator.userAgent,
          origin: document.location.origin,
        },
      });
    }
    if (!res) {
      throw "No response from fetch";
    }
  } catch (e) {
    console.log("1. Error while fetching the server", e);
    throw "Error 1: Network Problems.";
  }

  if (!res?.ok) {
    let js = null;
    try {
      js = await res.json();
    } catch (e) {}

    if (js) {
      if (res.status == 422) {
        let err = ""; //"<ul>";
        for (const detail of js.detail) {
          err += "<li>" + detail.loc[1] + " " + detail.msg + "</li>";
        }
        //err += "</ul>";
        console.error("Error 3: Problems with the api inputs", err);
        throw err;
      } else {
        console.error("Error 4: Server Internal Error", js);
        throw String(js.detail) || "Error 4: Server Internal Error";
      }
    }
    console.error("Error 5: Server Internal Error", res.statusText);
    throw "Error 5: Server Internal Error";
  }

  let js = null;

  let text_res = res.clone();
  let blob_res = res.clone();
  try {
    js = await res.json();
    //console.log("json", js);
  } catch (e) {
    try {
      // console.log("will try and get a blob");
      let blob = await blob_res.blob();
      //  console.log("blob loaded");
      let extractedFileName = null;

      const contentDisposition = blob_res.headers.get("Content-Disposition");

      if (contentDisposition) {
        const matches = /filename=([^;]+)/.exec(contentDisposition);
        if (matches && matches[1]) {
          extractedFileName = matches[1].trim(); // Remove any extra spaces
        }
        if (matches.length > 1) {
          extractedFileName = matches[1].replaceAll('"', "");

          const file = new File([blob], extractedFileName, {
            type: blob.type, // Use the Blob's type for the MIME type
            lastModified: new Date().getTime(), // Use current time as the last modified time
          });

          return { status: "done", result: file };
        }
      }

      return { status: "done", result: blob };
    } catch (e) {
      try {
        //console.log("will try and get a text");
        let txt = await text_res.text();
        //console.log("text loaded");
        return txt;
      } catch (e) {
        console.error("2. Error while processing the fetch response", e);
        throw "Error 2: Cannot process Server results.";
      }
    }
  }
  if (typeof js === "object" && "status_code" in js) {
    if (js.status_code != 200) {
      console.error(
        "Error 6: fetch returned a valid json but the status_code field is not 200",
        js
      );

      throw js?.detail || "Error 6: Server Internal Error";
    }
  }
  return js;
};

export default helper;

export const sendMessage = async (data) => {
  return await helper("email/send", data);
};

export const sendMessageTo = async (data) => {
  return await helper("email/send_to", data);
};

export const createSession = async (quantity, product_name) => {
  let data = { quantity: quantity, product_name: product_name };
  return await helper("payment/create_checkout", data);
};

export const getSession = async (order_id) => {
  let data = { order_id: order_id };
  const res = await helper("payment/finalize_order", data, "GET");
  return res;
};

export const create_trial = async (product_name, email) => {
  let data = { quantity: 1, product_name: product_name, customer_email: email };
  const res = await helper("payment/create_trial", data);
  return res;
};

export const subscribe = async (email) => {
  let data = { email: email };
  const res = await helper("users/subscribe", data);
  return res;
};
