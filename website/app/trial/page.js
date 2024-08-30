"use client";
import { useState, useEffect } from "react";
import * as server from "../../server";
import { useFunction } from "../../server";
import { FileUploader } from "../../lib/drag/FileUploader";
import { SmartError } from "../../smart";
import * as utils from "../../utils";
import js from "../../../config/languages.json";

const POLL_LATENCY = process.env.NEXT_PUBLIC_APP_ENV == "prod" ? 1000 : 4000;

const Trial = () => {
  const [api, setApi] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [fileUrl, setFileUrl] = useState(null);
  const [image64, setImage64] = useState(null);
  const [document, setDocument] = useState(null);
  const [translated_image64, setTranslated_image64] = useState(null);
  const [sourceLanguage, setSourceLanguage] = useState("English");
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [translationModel, setTranslationModel] = useState("google");
  const [accuracy, setAccuracy] = useState(0.72);
  const [deleteOnly, setDeleteOnly] = useState(false);
  //const {data, error,loading, launch}=useFunction(async()=>server.translate(image64))

  const convertToBase64 = (file) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = () => {
      setImage64(reader.result);
    };
    reader.onerror = (error) => {
      console.error("Error converting file to Base64:", error);
    };
  };

  const isImage = (file = null) => {
    return false; //((file || document)?.type || "").includes("image/");
  };

  const poll = async (id, counter = 0) => {
    const polling_interval = 1000; // in mseconds
    const time_out = 5; // in minutes
    const max_attempts = (time_out * 60 * 1000) / polling_interval;
    if (counter > max_attempts) {
      setLoading(false);
      setError("Error: No results after " + max_attempts + " attempts.");
    } else {
      let ret = null;
      try {
        if (isImage()) {
          ret = await server.get_translation(id);
        } else {
          ret = await server.document_get_translation(id);
        }
        if (ret?.status == "done") {
          setLoading(false);
          if (isImage()) {
            setTranslated_image64(ret.result);
          } else {
            let blob = ret.result;
            let url = window.URL.createObjectURL(blob);
            setFileUrl(url);
          }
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
  const launch = async () => {
    try {
      setLoading(true);
      setError(null);
      setFileUrl(null);
      let res = null;
      if (isImage()) {
        res = await server.request_translation(
          api,
          image64,
          fileName,
          sourceLanguage,
          targetLanguage,
          translationModel,
          accuracy,
          deleteOnly
        );
      } else {
        res = await server.document_request_translation(
          api,
          document,
          sourceLanguage,
          targetLanguage,
          translationModel
        );
      }
      const document_id = res.document_id;
      poll(document_id);
    } catch (e) {
      console.log("Error", e);
      setLoading(false);
      setError(JSON.stringify(e));
    }
  };
  useEffect(() => {
    setTranslated_image64(null);
    setFileUrl(null);
    setError(null);
    setLoading(false);
  }, [image64, fileName]);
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
              setFileName(files[0].name);
              setDocument(files[0]);
              if (isImage(files[0])) {
                convertToBase64(files[0]);
              }
            }}
          />
          {fileName && !isImage() && <p>File: {fileName}</p>}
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

              <div className="my-0 row g-3">
                <label className="col-sm-3 col-form-label">
                  Translation Model:
                </label>
                <div className="col-sm-3">
                  <select
                    className="form-select form-select-sm"
                    onChange={(e) => setTranslationModel(e.target.value)}
                  >
                    <option
                      selected={translationModel == "google"}
                      value="google"
                    >
                      Google
                    </option>
                    <option
                      selected={translationModel == "deepl"}
                      value="deepl"
                    >
                      DeepL
                    </option>
                  </select>{" "}
                </div>
              </div>
            </div>
          )}
          <div className="my-0 row g-3">
            <label className="col-sm-3 col-form-label">Target Language:</label>
            <div className="col-sm-3">
              <select
                className="form-select form-select-sm"
                onChange={(e) => setTargetLanguage(e.target.value)}
              >
                {js.data.map((l) => {
                  if (
                    (translationModel == "google" && l.google) ||
                    (translationModel == "deepl" && l.deepl)
                  ) {
                    return (
                      <option
                        selected={targetLanguage == l.language}
                        value={l.language}
                      >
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
                  className="form-select form-select-sm"
                  onChange={(e) => setSourceLanguage(e.target.value)}
                >
                  {js.data.map((l) => (
                    <option
                      selected={sourceLanguage == l.language}
                      value={l.language}
                    >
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
            <label className="col-sm-3 col-form-label">Your Api Key:</label>
            <div className="col-sm-5">
              <input
                type="text"
                defaultValue={api}
                onBlur={(e) => setApi(e.target.value)}
                className="form-control form-control-sm"
                placeholder="..."
              />
            </div>
            <div className="col-sm-4 pe-1">
              <span
                type="submit"
                onClick={(e) => {
                  if (!loading) launch();
                }}
                className="btn-getstarted mb-3"
              >
                Translate
                {loading && (
                  <span
                    className="ms-1 spinner-border spinner-border-sm "
                    role="status"
                    aria-hidden="true"
                  ></span>
                )}
              </span>
            </div>
          </div>
          <SmartError error={error} />
          {fileUrl && (
            <a href={fileUrl} download>
              Download translated document
            </a>
          )}
          {isImage() && (
            <div className="my-2 row g-3">
              <div className="col-sm-6 ">
                <img
                  className="me-0 img-responsive"
                  src={image64}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              <div className="col-sm-6 ">
                <img
                  className="ms-0 img-responsive"
                  style={{ width: "100%", height: "100%" }}
                  src={translated_image64 ? translated_image64 : null}
                />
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
