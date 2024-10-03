"use client";
import { useState, useEffect } from "react";
import { redirect, useRouter } from "next/navigation";
import Link from "next/link";
import * as server from "../../server";
import { useFunction } from "../../server";
import * as utils from "../../utils";
import { SmartError, SmartSuccess, SmartButton } from "../../smart";

const Admin = () => {
  const [authorized, setAuthorized] = useState(false);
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
    let html = template;

    const lines = csv.split("\n");
    const header = lines[0].split(",");
    let res = `${header.join(",")},status,sent\n`;
    for (var j = 1; j < lines.length; j++) {
      let email = null;
      let subject = "Email from DigitalPixo";
      const line = lines[j].split(",");
      for (var i = 0; i < header.length; i++) {
        html = html.replaceAll(`[${header[i]}]`, line[i]);
        if (header[i] === "email") {
          email = line[i];
        }
        if (header[i] === "subject") {
          subject = line[i];
        }
      }
      try {
        let ret = null;
        if (email)
          ret = await launch({ email: email, subject: subject, message: html });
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
        {" "}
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
          <SmartButton
            text="Send"
            onClick={send}
            loading={serverWorking}
            disabled={serverWorking}
          />
          <SmartError error={serverError} />
          <SmartSuccess message={data} />
          <LiveEditor csv={csv} onHtml={setTemplate} />
        </div>
      </div>
    </>
  );
};

export default Admin;

export const LiveEditor = ({ csv, onHtml = null }) => {
  const [body, setBody] = useState(
    `<div class="email-container">
  <div class="header">
      <img src="https://digitalpixo.com/logo-black.png" alt="Company Logo">
  </div>
  <div class="content">
      <h1>Thank You for using DigitalPixo</h1>
      <p>Dear [name],</p>
      <p>Thank you for choosing DigitalPixo</p>
      <p>We're delighted to have you with us and excited for you to experience your new product.</p>
      <p><strong>Your API Key:</strong> [api_key]</p>
      <p>You can read the <a href="https://digitalpixo.com/instructions">instructions</a> or <a href="https://digitalpixo.com/trial?key=[api_key]">try it online</a> . If you have any questions, feel free to contact our friendly support team.</p>
      <div class="button">
          <a href="https://digitalpixo.com/#contact">Contact Us</a>
      </div>
      <p>We hope you enjoy translating with us!</p>
      <p>Warm regards,<br>
      The DigitalPixo Team</p>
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
.header {
    text-align: center;
    padding-bottom: 10px;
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
  // Function to update the iframe content
  const updateIframe = () => {
    const iframe = document.getElementById("preview");
    const iframeContent = iframe.contentWindow.document;
    let res = `
      <html>
        <head>
          <style>${css}</style>
        </head>
        <body>${body}</body>
      </html>
    `;
    onHtml(res);
    iframeContent.open();
    iframeContent.write(res);
    iframeContent.close();
  };

  // Update iframe when html or css changes
  useEffect(() => {
    updateIframe();
  }, [body, css, csv]);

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
        <h2>HTML</h2>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows="10"
          placeholder="Write your HTML here"
          style={{ width: "100%", padding: "10px", fontFamily: "monospace" }}
        />
      </div>

      <div style={{ flex: "1" }}>
        <h2>Preview</h2>
        <iframe
          id="preview"
          style={{
            width: "100%",
            height: "800px",
            border: "1px solid #ccc",
            backgroundColor: "white",
          }}
          title="Preview"
        />
      </div>
    </div>
  );
};
