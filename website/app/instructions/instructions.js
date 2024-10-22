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
import * as utils from "../../utils";

const DOMAIN = server.SERVER_PROD_DOMAIN;

export const metadata = {
  title: "DigitalPixo API Instructions",
  description:
    "Instructions about the API to translate documents and pictures programatically.",
};

const Parameter = ({ name, type, isRequired = false, children }) => {
  const { t } = useTranslation();
  return (
    <li className="list-group-item">
      <div>
        <span>
          <strong>{name}</strong>
        </span>
        <span className="ms-3 text-muted">{type}</span>
        {isRequired && (
          <span className="ms-3 text-secondary">
            <strong>{t("Required")}</strong>
          </span>
        )}
      </div>
      {children}
    </li>
  );
};

const ApiParams = ({ end_point, method = "POST", descriptions }) => {
  const { t } = useTranslation();
  return (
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
            {t(des.description)}
          </Parameter>
        ))}
      </ul>
    </div>
  );
};

const ApiDoc = ({
  end_point,
  method = "POST",
  responses = [],
  descriptions,
  useForm = false,
}) => {
  const { t } = useTranslation();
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
            {`${t("Response")}${response.if ? " - " + t(response.if) : ""}:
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
const SupportedFormats = () => {
  const { t } = useTranslation();
  return (
    <div className="my-3">
      <p>
        {t("ApiFormats")}: {FILE_FORMATS.map((f) => f.toUpperCase()).join(", ")}
      </p>
      {t("ApiMaxSize")}: {FILE_MAX_SIZE} MB
    </div>
  );
};
const ReturnedFormats = () => {
  const { t } = useTranslation();
  return (
    <>
      {FILE_FORMATS.includes("pdf") ? (
        <div className="my-3">{t("ApiPng")}</div>
      ) : (
        <div className="my-3">{t("ApiPng")}</div>
      )}
    </>
  );
};

const Instructions = () => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Api")}</h2>
        </div>
        <div className="container small p-3">
          <div className="mt-3" style={{ marginBottom: "30px" }}>
            {t("ApiOneTwo1")} <Link href="#OneCall">{t("ApiOneTwo2")}</Link>{" "}
            {t("ApiOneTwo3")} <Link href="#TwoCalls">{t("ApiOneTwo4")}</Link>{" "}
            {t("ApiOneTwo5")}
            <br />
            <br />
            {t("ApiUrl")}{" "}
            <Link href={DOMAIN} target="_blank" rel="noopener noreferrer">
              {DOMAIN}
            </Link>
          </div>

          <h4 className="my-3" id="Credits">
            {t("ApiRemaining")}
          </h4>
          <div className="my-3">{t("ApiRemainingDescription")}</div>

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
            {t("ApiOne")}
          </h4>
          <div className="my-3">{t("ApiOneDescription")}</div>

          <SupportedFormats />

          <ReturnedFormats />

          <ApiDoc
            end_point="document/translate"
            useForm={true}
            responses={[{ response: t("A File") }]}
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
            {t("ApiTwo")}
          </h4>
          <h6 className="my-3">{t("ApiTwo1")}</h6>
          <div className="my-3">{t("ApiTwo1Description")}</div>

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
          <h6 className="my-3">{t("ApiTwo2")}</h6>
          <div className="my-3">{t("ApiTwo2Description")}</div>
          <div className="my-3">
            {t("ApiTwo2Json")}: {`{status: "in progress"}`}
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
                response: t("A File"),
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
            {t("ApiLanguages")}
          </h4>
          <div className="my-3">
            <div className="row">
              <div className="col">
                {languages.data.map(
                  (l) =>
                    l.google && (
                      <li key={"google_" + l.language}>
                        {utils.capitalizeFirstLetter(t(l.language))} (
                        {t(l.language, l.language)})
                      </li>
                    )
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Instructions;
