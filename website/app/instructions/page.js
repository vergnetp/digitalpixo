"use client";
import Link from "next/link";
import { Light as SyntaxHighlighter } from "react-syntax-highlighter";
import js from "react-syntax-highlighter/dist/esm/languages/hljs/javascript";
import docco from "react-syntax-highlighter/dist/esm/styles/hljs/docco";
import d from "react-syntax-highlighter/dist/esm/styles/hljs/shades-of-purple"; //routeros'
SyntaxHighlighter.registerLanguage("javascript", js);
import languages from "../../../config/languages.json";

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
      {descriptions.map((des) => (
        <Parameter name={des.name} type={des.type} isRequired={des.isRequired}>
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
  fetch("https://api.digitalpixo.com/${end_point}", {     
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
    var code = `fetch("https://api.digitalpixo.com/${end_point}", {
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
      code = `fetch("https://api.digitalpixo.com/${end_point}?${params}")`;
    }
  }
  return (
    <div className="row g-3">
      <div className="my-3 col-sm-6">
        <ApiParams
          end_point={end_point}
          descriptions={descriptions}
          method={method}
        />
      </div>
      <div className="my-3 col-sm-1"></div>
      <div className="my-3 col-sm-5">
        <SyntaxHighlighter language="javascript" style={d} wrapLongLines={true}>
          {code}
        </SyntaxHighlighter>
        {responses.map((response) => (
          <SyntaxHighlighter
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

const Instructions = () => (
  <>
    <section />
    <section className="section">
      <div className="container section-title pb-0" data-aos="fade-up">
        <h2>Instructions</h2>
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
              example: "hi4h2u-jk4nji",
            },
          ]}
        />

        <h4 className="my-3" id="OneCall">
          One Call Only
        </h4>
        <div className="my-3">
          This send the document to the server and wait until the translated
          document is returned. Translation time depends on the document size
          and server load, but should be in the order of seconds for small
          documents and 1-2 minutes for larger documents once translation has
          started.
        </div>

        <div className="my-3">
          Please be aware that the uploaded document is automatically removed
          from the server once the translated document has been downloaded. You
          have to upload the document again in order to restart the translation.
        </div>

        <div className="my-3">
          Pictures can be sent as string 64 to the following endpoints.
        </div>

        <div className="my-3">
          Supported formats: Any picture (JPEG, PNG, etc.).
        </div>

        <div className="my-3">
          Note that pictures are always returned as PNG to avoid any loss in
          quality.
        </div>

        <ApiDoc
          end_point="image/translate"
          responses={[
            {
              if: "If return_file is set to false",
              response: {
                status: "done",
                result: "data:image/png;base64,iV...SUVORK5CYII=",
              },
            },
            { if: "If return_file is set to true", response: "A File" },
          ]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: "hi4h2u-jk4nji",
            },
            {
              name: "image",
              type: "string",
              isRequired: true,
              description: `The base 64 string representation of the image.`,
              example: "data:image/jpeg;base64,iV...SUVORK5CYII=",
            },
            {
              name: "target_language",
              type: "string",
              isRequired: false,
              description: `The language to translate to. Defaults to "English".`,
              example: "German",
            },
            {
              name: "translation_model",
              type: "string",
              isRequired: false,
              description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
              example: "deepl",
            },
            {
              name: "delete_only",
              type: "bool",
              isRequired: false,
              description: `Wether to delete the text only or also translate it. Defaults to false.`,
              example: true,
            },
            {
              name: "return_file",
              type: "bool",
              isRequired: false,
              description: `Wether to return the file or the content (string 64 representation of an image). Default to false.`,
              example: false,
            },
          ]}
        />

        <div className="my-3">
          Other documents need to be submitted via a form to the following
          endpoints.
        </div>
        <div className="my-3">
          Supported formats: PDF, DOCX, TXT, XML, HTML.
        </div>

        <div className="my-3">
          Please note that PDFs are returned as DOCX files to allow for further
          editing. You can easily convert them back to PDF using various tools.
        </div>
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
              example: "hi4h2u-jk4nji",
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
            {
              name: "translation_model",
              type: "string",
              isRequired: false,
              description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
              example: "deepl",
            },
          ]}
        />

        <h4 id="TwoCalls" className="my-3">
          Two Steps Call
        </h4>
        <h6 className="my-3">1. Request translation</h6>
        <div className="my-3">
          This call uploads a document and queues it for translation. The call
          returns once the upload is complete, returning a document ID which can
          be used to query the translation status and to download the translated
          document once translation is complete.
        </div>

        <div className="my-3">
          Please be aware that the uploaded document is automatically removed
          from the server once the translated document has been downloaded. You
          have to upload the document again in order to restart the translation.
        </div>

        <ApiDoc
          end_point="image/request_translate"
          responses={[{ response: { document_id: "saa44-dfs5" } }]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: "hi4h2u-jk4nji",
            },
            {
              name: "image",
              type: "string",
              isRequired: true,
              description: `The base 64 string representation of the image.`,
              example: "data:image/jpeg;base64,iV...SUVORK5CYII=",
            },
            {
              name: "target_language",
              type: "string",
              isRequired: false,
              description: `The language to translate to. Defaults to "English".`,
              example: "German",
            },
            {
              name: "translation_model",
              type: "string",
              isRequired: false,
              description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
              example: "deepl",
            },
            {
              name: "delete_only",
              type: "bool",
              isRequired: false,
              description: `Wether to delete the text only or also translate it. Defaults to false.`,
              example: true,
            },
          ]}
        />

        <ApiDoc
          end_point="document/request_translation"
          useForm={true}
          responses={[{ response: "A File" }]}
          descriptions={[
            {
              name: "api_key",
              type: "string",
              isRequired: true,
              description: "Your api key.",
              example: "hi4h2u-jk4nji",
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
            {
              name: "translation_model",
              type: "string",
              isRequired: false,
              description: `Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,
              example: "deepl",
            },
          ]}
        />
        <h6 className="my-3">2. Get the results</h6>
        <div className="my-3">
          We recommend polling the document status. Translation time depends on
          the document size and server load, but should be in the order of
          seconds for small documents and 1-2 minutes for larger documents once
          translation has started.
        </div>
        <div className="my-3">
          Once the status of the document translation process is done, the
          result can be downloaded.
        </div>
        <div className="my-3">
          For privacy reasons the translated document is automatically removed
          from the server once it was downloaded and cannot be downloaded again.
        </div>

        <ApiDoc
          end_point="image/get_translation"
          responses={[
            {
              if: "If the server is still working",
              response: { status: "in progress" },
            },
            {
              if: "If the translation is complete",
              response: {
                status: "done",
                result: "data:image/png;base64,iV...SUVORK5CYII=",
              },
            },
            {
              if: "If the translation is complete and return_file is true",
              response: "A File.",
            },
          ]}
          descriptions={[
            {
              name: "document_id",
              type: "string",
              isRequired: true,
              description: "The image id returned from Step 1.",
              example: "saa44-dfs5",
            },
            {
              name: "return_file",
              type: "bool",
              isRequired: false,
              description: `Wether to return the file or the content (string 64 representation of an image). Default to false.`,
              example: false,
            },
          ]}
        />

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
              description: "The image id returned from Step 1.",
              example: "saa44-dfs5",
            },
          ]}
        />

        <h4 id="Languages" className="my-3">
          Supported Languages
        </h4>
        <div className="my-3">
          <div className="row">
            <div className="col">
              <p>Google support those languages:</p>

              {languages.data.map((l) => l.google && <li>{l.language}</li>)}
            </div>
            <div className="col">
              <p>DeepL support those languages:</p>
              {languages.data.map((l) => l.deepl && <li>{l.language}</li>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  </>
);

export default Instructions;
