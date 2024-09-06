"use client";
import { useState, useEffect } from "react";
import * as server from "../../server";
import { useFunction } from "../../server";
import { FileUploader } from "../../lib/drag/FileUploader";
import { SmartError, SmartButton } from "../../smart";
import * as utils from "../../utils";
import js from "../../../config/languages.json";

const POLL_LATENCY = process.env.NEXT_PUBLIC_APP_ENV == "prod" ? 1000 : 4000;

const Trial = () => {
  const remaining_credits_call = useFunction(server.get_reaminging_credits);
  const [api, setApi] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sourceFileName, setSourceFileName] = useState(null);
  const [sourceFileUrl, setSourceFileUrl] = useState(null);
  const [sourceFile, setSourceFile] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [sourceLanguage, setSourceLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [translationModel, setTranslationModel] = useState("google");
  const [accuracy, setAccuracy] = useState(0.72);
  const [deleteOnly, setDeleteOnly] = useState(false);
  useEffect(() => {
    remaining_credits_call.launch(api);
  }, [api, translatedFileUrl]);

  const isImage = (file = null) => {
    return ((file || sourceFile)?.type || "").includes("image/");
  };

  const poll = async (id, counter = 0) => {
    const time_out = 5; // in minutes
    const max_attempts = (time_out * 60 * 1000) / POLL_LATENCY;
    if (counter > max_attempts) {
      setLoading(false);
      setError("Error: No results after " + max_attempts + " attempts.");
    } else {
      let ret = null;
      try {
        ret = await server.document_get_translation(id);
        if (ret?.status == "done") {
          setLoading(false);
          let blob = ret.result;
          let url = window.URL.createObjectURL(blob);
          setTranslatedFileUrl(url);
        } else {
          setTimeout(poll, POLL_LATENCY, id, counter + 1);
        }
      } catch (e) {
        console.log("Error in get_translation", e);
        setError(e);
        setLoading(false);
      }
    }
  };
  const translate = async () => {
    try {
      setLoading(true);
      setError(null);
      setTranslatedFileUrl(null);
      let res = null;
      res = await server.document_request_translation(
        api,
        sourceFile,
        sourceLanguage,
        targetLanguage,
        translationModel,
        deleteOnly
      );
      const document_id = res.document_id;
      poll(document_id);
    } catch (e) {
      console.log("Error", e);
      setLoading(false);
      setError(JSON.stringify(e));
    }
  };
  useEffect(() => {
    setTranslatedFileUrl(null);
    setError(null);
    setLoading(false);
  }, [sourceFileName, targetLanguage, translationModel, sourceLanguage, api]);
  useEffect(() => {
    const queryParameters = new URLSearchParams(window.location.search);
    const key = queryParameters.get("key");
    setApi(key);
  }, []);
  return (
    <>
      <section className="pb-0" />
      <section className="section pb-0 ">
        <div className="container section-title pb-0 mb-0" data-aos="fade-up">
          <h2>Demo</h2>
        </div>
      </section>

      <div className="mt-0 mb-3 row g-3 p-3 small">
        <div className="col-sm-3"></div>
        <div className="col-sm-6">
          <FileUploader
            onError={(errMsg) => setError(errMsg)}
            onDrop={(files) => {
              if (len(files) > 0 && files[0]) {
                setSourceFileName(files[0].name);
                setSourceFile(files[0]);
                let url = window.URL.createObjectURL(files[0]);
                setSourceFileUrl(url);
              }
            }}
          />
          {sourceFileName && (
            <p className="fst-italic">File: {sourceFileName}</p>
          )}
          {isImage() && (
            <div>
              <div className="my-0 row g-3">
                <div className="mx-2 form-check">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={deleteOnly}
                    onChange={(e) => {
                      setDeleteOnly(!deleteOnly);
                    }}
                  />
                  <label className="form-check-label" htmlFor="exampleCheck1">
                    Delete Text Only
                  </label>
                </div>
              </div>
            </div>
          )}
          <div className="my-0 row g-3">
            <label className="col-sm-3 col-form-label">
              Translation model:
            </label>
            <div className="col-sm-3">
              <select
                value={translationModel}
                className="form-select form-select-sm"
                onChange={(e) => setTranslationModel(e.target.value)}
              >
                {["google", "deepl"].map((l) => {
                  return (
                    <option key={l} value={l}>
                      {l.replace("google", "Google").replace("deepl", "DeepL")}
                    </option>
                  );
                })}
              </select>{" "}
            </div>
          </div>
          <div className="my-0 row g-3">
            <label className="col-sm-3 col-form-label">Target Language:</label>
            <div className="col-sm-3">
              <select
                value={targetLanguage}
                className="form-select form-select-sm"
                onChange={(e) => setTargetLanguage(e.target.value)}
              >
                {js.data.map((l) => {
                  if (
                    (translationModel == "google" && l.google) ||
                    (translationModel == "deepl" && l.deepl)
                  ) {
                    return (
                      <option key={l.language} value={l.language}>
                        {l.language}
                      </option>
                    );
                  }
                })}
              </select>{" "}
            </div>
          </div>
          {false && (
            <div className="my-0 row g-3">
              <label className="col-sm-3 col-form-label">
                Source Language:
              </label>
              <div className="col-sm-3">
                <select
                  value={sourceLanguage}
                  className="form-select form-select-sm"
                  onChange={(e) => setSourceLanguage(e.target.value)}
                >
                  {js.data.map((l) => (
                    <option key={l.language} value={l.language}>
                      {l.language}
                    </option>
                  ))}
                </select>
              </div>

              <label className="col-sm-3 col-form-label">
                Accuracy ({utils.formatAmount(accuracy * 100, 0)}%):
              </label>
              <div className="col-sm-3">
                <input
                  type="range"
                  className="form-range"
                  min="0"
                  max="1"
                  step="0.01"
                  defaultValue={accuracy}
                  onChange={(e) => setAccuracy(e.target.value)}
                />
              </div>
            </div>
          )}
          <div className="my-0 row g-3">
            <div className="col-sm-3">
              <label className="col-form-label ">Your Api Key: </label>
            </div>
            <div className="col-sm-5 ">
              <input
                type="text"
                defaultValue={api}
                onBlur={(e) => setApi(e.target.value)}
                className="form-control form-control-sm"
                placeholder="..."
              />
            </div>
            <div className="col-sm-4 pe-1">
              <SmartButton
                text="Translate"
                loading={loading}
                disabled={loading}
                onClick={translate}
              >
                {remaining_credits_call.data ? (
                  <span
                    className={
                      "position-absolute top-0 start-100 translate-middle  badge rounded-pill bg-" +
                      (remaining_credits_call.data.remaining_credits > 0
                        ? "success"
                        : "danger")
                    }
                  >
                    {remaining_credits_call.data.remaining_credits} left
                    <span className="visually-hidden">
                      {remaining_credits_call.data.remaining_credits} left
                    </span>
                  </span>
                ) : (
                  <></>
                )}
              </SmartButton>
            </div>
          </div>
          {remaining_credits_call.data && (
            <div className="mt-0 row g-3 fst-italic">
              {(remaining_credits_call.data.remaining_credits > 1 && (
                <div>
                  With this key, you can access{" "}
                  {remaining_credits_call.data.remaining_credits} more
                  translations before it expires
                </div>
              )) ||
                (remaining_credits_call.data.remaining_credits == 1 && (
                  <div>
                    With this key, you can access{" "}
                    {remaining_credits_call.data.remaining_credits} more
                    translation before it expires
                  </div>
                )) ||
                (remaining_credits_call.data.remaining_credits == 0 && (
                  <div>
                    This key has been fully used. Please order another one.
                  </div>
                ))}
            </div>
          )}
          <SmartError error={error} />
          {translatedFileUrl && (
            <div className=" row g-3">
              <div>
                <a className="fw-bold" href={translatedFileUrl} download>
                  Download translated document
                </a>
              </div>
            </div>
          )}
          {isImage() && (
            <div className="my-2 row g-3">
              <div className="col-sm-6 ">
                <img
                  alt="Original image"
                  className="me-0 img-responsive"
                  src={sourceFileUrl}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              <div className="col-sm-6 ">
                {translatedFileUrl && (
                  <img
                    alt="Translated image"
                    className="ms-0 img-responsive"
                    style={{ width: "100%", height: "100%" }}
                    src={translatedFileUrl}
                  />
                )}
              </div>

              {/* {data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>} */}
            </div>
          )}
        </div>
        <div className="col-sm-3"></div>
      </div>
    </>
  );
};

export default Trial;
