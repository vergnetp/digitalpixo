"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import Link from "next/link";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import js from "react-syntax-highlighter/dist/esm/languages/hljs/javascript";
import docco from "react-syntax-highlighter/dist/esm/styles/hljs/docco";
import d from "react-syntax-highlighter/dist/esm/styles/hljs/shades-of-purple"; //routeros'
SyntaxHighlighter.registerLanguage("javascript", js);
import languages from "../../../config/languages.json";
import * as server from "../../server";
import {
  FILE_FORMATS,
  FILE_MAX_SIZE,
  SHOW_MODELS,
} from "../../config/index.js";

const DOMAIN = server.SERVER_PROD_DOMAIN;

export const metadata = {
  title: "DigitalPixo API Instructions",
  description:
    "Instructions about the API to translate documents and pictures programatically.",
};

const Parameter = ({ name, type, isRequired = false, children }) => (
  <li className="list-group-item">
    <div>
      <span>
        <strong>{name}</strong>
      </span>
      <span className="ms-3 text-muted">{type}</span>
      {isRequired && (
        <span className="ms-3 text-secondary">
          <strong>Required</strong>
        </span>
      )}
    </div>
    {children}
  </li>
);

const ApiParams = ({ end_point, method = "POST", descriptions }) => (
  <div className="card">
    <ul className="list-group list-group-flush">
      <li className="list-group-item">
        <h4 className="mt-1 ">
          <span>{method}</span>
          <span className="ms-3">{end_point}</span>
        </h4>
      </li>
      {descriptions.map((des, i) => (
        <Parameter
          key={"param_" + i}
          name={des.name}
          type={des.type}
          isRequired={des.isRequired}
        >
          {des.description}
        </Parameter>
      ))}
    </ul>
  </div>
);

const ApiDoc = ({
  end_point,
  method = "POST",
  responses = [],
  descriptions,
  useForm = false,
}) => {
  if (useForm) {
    let body = descriptions.map((des) => {
      let quote = des.type === "string" ? '"' : "";
      return `  formData.append(${des.name}: ${quote}${
        des.example === false ? des.example : des.example || des.type
      }${quote})`;
    });
    body = body.join(",\n");
    var code = `  let formData = new FormData()
${body}
  fetch("${DOMAIN}/${end_point}", {     
        method: "${method}",
        body: formData
  })`;
  } else {
    let body = descriptions.map((des) => {
      let quote = des.type === "string" ? '"' : "";
      return `            "${des.name}": ${quote}${
        des.example === false ? des.example : des.example || des.type
      }${quote}`;
    });
    body = body.join(",\n");
    var code = `fetch("${DOMAIN}/${end_point}", {
        headers: {
            "Content-Type": "application/json"
        },
        method: "${method}",
        body: JSON.stringify({
${body}
        })
    })`;
    if (method === "GET") {
      let params = descriptions.map(
        (des) => `${des.name}=${des.example || des.type}`
      );
      params = params.join("&");
      code = `fetch("${DOMAIN}/${end_point}?${params}")`;
    }
  }
  return (
    <div className="row g-3">
      <div className="my-3 col me-3">
        <ApiParams
          end_point={end_point}
          descriptions={descriptions}
          method={method}
        />
      </div>

      <div className="my-3 col ms-3">
        <SyntaxHighlighter language="javascript" style={d} wrapLongLines={true}>
          {code}
        </SyntaxHighlighter>
        {responses.map((response, i) => (
          <SyntaxHighlighter
            key={"code_" + i}
            language="javascript"
            style={docco}
            wrapLongLines={true}
          >
            {`Response${response.if ? " - " + response.if : ""}:
${
  typeof response.response === "string"
    ? response.response
    : JSON.stringify(response.response, null, " ")
}`}
          </SyntaxHighlighter>
        ))}
      </div>
    </div>
  );
};

const api_key_example = "hi4h2u-jk4nji";
const document_id_example = "saa44-dfs5";
const SupportedFormats = () => (
  <div className="my-3">
    <p>
      Supported formats: {FILE_FORMATS.map((f) => f.toUpperCase()).join(", ")}
    </p>
    Max size: {FILE_MAX_SIZE} MB
  </div>
);
const ReturnedFormats = () => (
  <>
    {FILE_FORMATS.includes("pdf") ? (
      <div className="my-3">
        Please note that pictures are always returned as PNG to avoid any loss
        in quality.
      </div>
    ) : (
      <div className="my-3">
        Please note that pictures are always returned as PNG to avoid any loss
        in quality.
      </div>
    )}
  </>
);
const Instructions = () => (
  <>
    <section />
    <section className="section">
      <div className="container section-title pb-0" data-aos="fade-up">
        <h2>API</h2>
      </div>
      <div className="container small p-3">
        <div className="mt-3" style={{ marginBottom: "30px" }}>
          You can either make <Link href="#OneCall">one call</Link> to the
          service (with a timeout of a few minutes) or{" "}
          <Link href="#TwoCalls">launch the translation</Link> and poll for the
          results.
          <br />
          The list of available translation{" "}
          <Link href="#Languages">languages</Link> depends on the translation
          model you choose.
          <br />
          <br />
          The api url is{" "}
          <Link href={DOMAIN} target="_blank" rel="noopener noreferrer">
            {DOMAIN}
          </Link>
          .
        </div>

        <h4 className="my-3" id="Credits">
          Remaining Translations
        </h4>
        <div className="my-3">
          You can check how much translations are left for your API key.
        </div>

        <ApiDoc
          end_point="api/get_remaining_credits"
          method="GET"
          responses={[{ response: { remaining_credits: 98 } }]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: api_key_example,
            },
          ]}
        />

        <h4 className="my-3" id="OneCall">
          One Call Only
        </h4>
        <div className="my-3">
          This send the document to the server and wait until the translated
          document is returned.
          <br />
          Translation time depends on the document size and server load, but
          should be in the order of seconds for small documents and possibly a
          couple minutes for larger documents.
        </div>

        <SupportedFormats />

        <ReturnedFormats />

        <ApiDoc
          end_point="document/translate"
          useForm={true}
          responses={[{ response: "A File" }]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: api_key_example,
            },
            {
              name: "file",
              type: "file",
              isRequired: true,
              description: `The file.`,
              example: `document.getElementById("upload-file").files[0]`,
            },
            {
              name: "target_language",
              type: "string",
              isRequired: false,
              description: `The language to translate to. Defaults to "English".`,
              example: "German",
            },
            ...(SHOW_MODELS
              ? [
                  {
                    name: "translation_model",
                    type: "string",
                    isRequired: false,
                    description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
                    example: "deepl",
                  },
                ]
              : []),
            {
              name: "delete_only",
              type: "bool",
              isRequired: false,
              description: `Wether to delete the text only. Especially relevant for images. Defaults to false.`,
              example: true,
            },
            {
              name: "editable",
              type: "bool",
              isRequired: false,
              description: `Wether to return an editable file format (i.e. docx for pdf). Defaults to false.`,
              example: true,
            },
            {
              name: "email_addresses",
              type: "string",
              isRequired: false,
              description: `A list of email addresses (comma separated) to send the translated document to. Defaults to none.`,
              example: "contact@digitalpixo.com,example@gmail.com",
            },
          ]}
        />

        <h4 id="TwoCalls" className="my-3">
          Two Steps Call
        </h4>
        <h6 className="my-3">1. Request translation</h6>
        <div className="my-3">
          This call uploads a document and queues it for translation. The call
          returns a document ID which can be used to query the translation
          status and to download the translated document once translation is
          complete.
        </div>

        <SupportedFormats />

        <ApiDoc
          end_point="document/request_translation"
          useForm={true}
          responses={[{ response: { document_id: document_id_example } }]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: api_key_example,
            },
            {
              name: "file",
              type: "file",
              isRequired: true,
              description: `The file.`,
              example: `document.getElementById("upload-file").files[0]`,
            },
            {
              name: "target_language",
              type: "string",
              isRequired: false,
              description: `The language to translate to. Defaults to "English".`,
              example: "German",
            },
            ...(SHOW_MODELS
              ? [
                  {
                    name: "translation_model",
                    type: "string",
                    isRequired: false,
                    description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
                    example: "deepl",
                  },
                ]
              : []),
            {
              name: "delete_only",
              type: "bool",
              isRequired: false,
              description: `Wether to delete the text only. Especially relevant for images. Defaults to false.`,
              example: true,
            },
            {
              name: "editable",
              type: "bool",
              isRequired: false,
              description: `Wether to return an editable file format (i.e. docx for pdf). Defaults to false.`,
              example: true,
            },
            {
              name: "email_addresses",
              type: "string",
              isRequired: false,
              description: `A list of email addresses (comma separated) to send the translated document to. Defaults to none.`,
              example: "contact@digitalpixo.com,example@gmail.com",
            },
          ]}
        />
        <h6 className="my-3">2. Get the results</h6>
        <div className="my-3">
          We recommend polling this endpoint, which returns the translated file,
          once available.
        </div>
        <div className="my-3">
          Until then, it returns a json: {`{status: "in progress"}`}
        </div>

        <ReturnedFormats />

        <ApiDoc
          end_point="document/get_translation"
          responses={[
            {
              if: "If the server is still working",
              response: { status: "in progress" },
            },
            {
              if: "If the translation is complete",
              response: "A File.",
            },
          ]}
          descriptions={[
            {
              name: "document_id",
              type: "string",
              isRequired: true,
              description: "The document ID returned from Step 1.",
              example: document_id_example,
            },
          ]}
        />

        <h4 id="Languages" className="my-3">
          Supported Languages
        </h4>
        <div className="my-3">
          <div className="row">
            <div className="col">
              {languages.data.map(
                (l) =>
                  l.google && <li key={"google_" + l.language}>{l.language}</li>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  </>
);

export default Instructions;
