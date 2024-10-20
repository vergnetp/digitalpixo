"use client";
import { useState, useEffect } from "react";
import * as server from "../../server";
import { useFunction } from "../../server";
import * as utils from "../../utils";
import { SmartError, SmartSuccess, SmartButton } from "../../smart";

const Admin = () => {
  const [authorized, setAuthorized] = useState(false);
  const [textOnly, setTextOnly] = useState(false);
  const [csv, setCsv] = useState(
    `email,name,api_key
john@gmail.com,John Isner,r97fh9er-e8uw8e`
  );
  const [template, setTemplate] = useState("");
  const { data, serverError, serverWorking, launch, reset } = useFunction(
    server.sendMessageTo
  );

  const send = async () => {
    if (!template) return;

    const lines = csv.split("\n");
    const header = lines[0].split(",");
    let res = `${header.join(",")},status,sent\n`;
    for (var j = 1; j < lines.length; j++) {
      let emailContent = template;
      let email = null;
      let subject = "Email from DigitalPixo";
      const line = lines[j].split(",");
      for (var i = 0; i < header.length; i++) {
        emailContent = emailContent.replaceAll(`[${header[i]}]`, line[i]);
        if (header[i] === "email") {
          email = line[i];
        }
        if (header[i] === "subject") {
          subject = line[i];
        }
      }

      try {
        let ret = null;
        if (email) {
          // Preserve line breaks and spaces for text-only emails
          const message = textOnly
            ? emailContent.replace(/<[^>]*>/g, "").replace(/\n/g, "\r\n") // Convert newlines for text format
            : emailContent;
          ret = await launch({
            email: email,
            subject: subject,
            message: message,
            text_only: textOnly,
          });
        }
        res = res + `${line.join(",")},${ret},${utils.getCurrentDateTime()}\n`;
        setCsv(res);
      } catch (e) {
        res = res + `${line.join(",")},${e}\n`;
        setCsv(res);
      }
    }
    setCsv(res);
  };

  useEffect(() => {
    const token = utils.getQueryParam(window, "token");
    if (token && token === server.get_admin_token()) {
      setAuthorized(true);
    }
  }, []);

  if (!authorized) {
    return (
      <>
        <section className="pb-0" />
        <section className="section pb-0">
          <div className="container section-title " data-aos="fade-up">
            <h2>Not Authorized</h2>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="pb-0" />
      <section className="section pb-0">
        <div className="container section-title " data-aos="fade-up">
          <h2>Admin</h2>
        </div>
      </section>

      <div className="container section-title ">
        <div className="my-3 row g-3">
          Recipients:
          <textarea
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            rows="10"
            placeholder="Write the email,name etc"
            style={{ width: "100%", padding: "10px", fontFamily: "monospace" }}
          />
          <div className="col-auto">
            <input
              type="checkbox"
              className="form-check-input me-2"
              checked={textOnly}
              onChange={() => setTextOnly(!textOnly)}
            />
            <label className="form-check-label me-3" htmlFor="exampleCheck1">
              Text Only
            </label>
          </div>
          <SmartButton
            text="Send"
            onClick={send}
            loading={serverWorking}
            disabled={serverWorking}
          />
          <SmartError error={serverError} />
          <SmartSuccess message={data} />
          <LiveEditor
            csv={csv}
            onHtml={setTemplate}
            textOnly={textOnly} // Passing textOnly flag to LiveEditor
          />
        </div>
      </div>
    </>
  );
};

export default Admin;

export const LiveEditor = ({ csv, onHtml = null, textOnly }) => {
  const [body, setBody] = useState(
    `<div class="email-container">
      <div class="header">
          <img src="https://digitalpixo.com/logo-black.png" alt="Company Logo">
      </div>
      <div class="content">
          <h1>Complimentary Translation Services</h1>
          <p>Dear [name],</p>
          <p>I hope you're well.</p>
          <p>We are offering complimentary access to our premium translation service to help streamline your document translation needs—quickly and free of charge, with a limit of 50 translations.</p>
          <p>
          Key Features:
          </p>
          <ul>
              <li><strong>Wide Language Support:</strong> Translate documents in hundreds of languages.</li>
              <li><strong>File Formats:</strong> Supports pictures, PDFs, Word, PowerPoint, XML, HTML, and more.</li>
              <li><strong>Bulk Upload:</strong> Easily drag and drop multiple documents—no technical skills required.</li>
              <li><strong>Free Access (50 Translations):</strong> Use your dedicated key for up to 50 translations at no cost.</li>
          </ul>
          <p>If you would like your access key, let me know, and we will provide it right away.</p>
          <p>Warm Regards,<br>The DigitalPixo Team<br/><a href="https://digitalpixo.com">www.digitalpixo.com</a></p>
          <div class="example">
              <img src="https://digitalpixo.com/Example3.jpg" alt="example">
              <img src="https://digitalpixo.com/Interface.jpg" alt="interface">
          </div>
      </div>
      <div class="footer">
          <p>DigitalPixo | info@digitalpixo.com</p>
          <p><a href="https://digitalpixo.com/privacy">Privacy Policy</a> | <a href="https://digitalpixo.com/tos">Terms of Service</a></p>
      </div>
    </div>`
  );

  const [css, setCss] = useState(
    `body {
      font-family: 'Helvetica Neue', Arial, sans-serif;
      background-color: #f3f4f6;
      margin: 0;
      padding: 0;
    }
    .email-container {
      background-color: #ffffff;
      width: 100%;
      max-width: 600px;
      margin: 20px auto;
      padding: 20px;
      border-radius: 10px;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    }
    .header, .example {
      text-align: center;
      padding-bottom: 10px;
    }
    .example img {
      margin-top: 20px;
      max-width: 350px;
    }
    .header img {
      max-width: 150px;
    }
    .content {
      font-size: 16px;
      color: #555555;
      line-height: 1.6;
    }
    .content h1 {
      color: #47b2e4;
      font-size: 28px;
    }
    .content p {
      margin: 10px 0;
    }
    .button {
      text-align: center;
      margin: 30px 0;
    }
    .button a {
      background-color: #47b2e4;
      color: #ffffff;
      text-decoration: none;
      padding: 12px 24px;
      border-radius: 5px;
      font-size: 16px;
    }
    .footer {
      text-align: center;
      color: #999999;
      font-size: 14px;
      padding-top: 20px;
      border-top: 1px solid #e0e0e0;
      margin-top: 30px;
    }
    .footer a {
      color: #47b2e4;
      text-decoration: none;
    }`
  );

  const updateHtml = () => {
    let res = textOnly
      ? body.replace(/<[^>]*>/g, "") // Strip HTML tags for text-only
      : //.replace(/\n/g, "\n") // Keep line breaks
        //.replace(/ {2,}/g, " ") // Normalize spaces
        //.trim() // Trim leading/trailing spaces
        `
      <html>
        <head>
          <style>${css}</style>
        </head>
        <body>${body}</body>
      </html>
    `;

    onHtml(res);

    const iframe = document.getElementById("preview");
    if (iframe) {
      const iframeContent = iframe.contentWindow.document;
      iframeContent.open();
      iframeContent.write(res);
      iframeContent.close();
    }
  };

  useEffect(() => {
    updateHtml();
  }, [body, css, csv, textOnly]);

  return (
    <div style={{ display: "flex", gap: "20px", padding: "20px" }}>
      <div style={{ flex: "1" }}>
        <h2>CSS</h2>
        <textarea
          value={css}
          onChange={(e) => setCss(e.target.value)}
          rows="10"
          placeholder="Write your CSS here"
          style={{ width: "100%", padding: "10px", fontFamily: "monospace" }}
        />
        <h2 className="mt-3">Email Body</h2>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows="15"
          placeholder="Write your email body here"
          style={{ width: "100%", padding: "10px", fontFamily: "monospace" }}
        />
      </div>
      <div style={{ flex: "1" }}>
        <h2>Preview</h2>
        {!textOnly ? (
          <iframe id="preview" style={{ width: "100%", height: "100%" }} />
        ) : (
          <textarea
            value={body?.replace(/<[^>]*>/g, "")}
            placeholder="preview"
            style={{
              width: "100%",
              height: "100%",
              padding: "10px",
              fontFamily: "monospace",
            }}
          />
        )}
      </div>
    </div>
  );
};
