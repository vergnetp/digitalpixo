"use client";
import { useState, useEffect } from "react";
import * as server from "../../server";
import { useFunction } from "../../server";
import { FileUploader } from "../../lib/drag/FileUploader";
import { SmartError, SmartButton } from "../../smart";
import * as utils from "../../utils";
import js from "../../../config/languages.json";
import {
  TRANSLATION_MODELS,
  POLL_LATENCY,
  FILE_FORMATS,
  FILE_MAX_SIZE,
} from "../../config";
//import { Register } from "../Register";

const StatusBar = ({
  id,
  apiKey,
  file,
  targetLanguage,
  translationModel,
  deleteOnly,
  sendEmail,
  emailAddress,
  onSelect = (id, url) => {},
  onTranslated = (id, url) => {},
  translationRequested,
  onDownload,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [requestedTime, setRequestedTime] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [translationStatus, setTranslationStatus] = useState(null);

  const handleClick = (e) => {
    onSelect(id, translatedFileUrl);
  };

  const handleDownload = () => {};

  const poll = async (document_id, counter = 0) => {
    const time_out = 5; // in minutes
    const max_attempts = (time_out * 60 * 1000) / POLL_LATENCY;
    if (counter > max_attempts) {
      setLoading(false);
      setError("Error: No results after " + max_attempts + " attempts.");
    } else {
      let ret = null;
      try {
        ret = await server.document_get_translation(document_id);
        setTranslationStatus(JSON.stringify(ret));
        if (ret?.status == "done") {
          setLoading(false);
          let blob = ret.result;
          let url = window.URL.createObjectURL(blob);
          setTranslatedFileUrl(url);
          onTranslated(id, url);
        } else {
          setTimeout(poll, POLL_LATENCY, document_id, counter + 1);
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
      setRequestedTime(utils.get_now());
      let res = null;
      res = await server.document_request_translation(
        apiKey,
        file,
        null,
        targetLanguage,
        translationModel,
        deleteOnly
      );
      const document_id = res.document_id;
      poll(document_id);
    } catch (e) {
      console.log("Error", e);
      setLoading(false);
      setError(e);
    }
  };

  useEffect(() => {
    if (translationRequested) translate();
  }, [translationRequested]);

  const progressStatus = () => {
    if (error) return "bg-danger";
    if (loading) return "bg-primary";
    return "bg-success";
  };
  const progressPercent = () => {
    if (loading) {
      return 50;
    } else {
      return 100;
    }
  };
  return (
    <div
      className="row bg-light mt-2 p-2 d-flex align-items-center"
      onClick={handleClick}
    >
      <div className="col-sm-12 col-md-auto d-flex align-items-center">
        <img
          height="66px"
          width="66px"
          src={window?.URL.createObjectURL(file)}
          alt="Original image"
          className="me-2"
        />
        <div
          className="d-flex align-items-center"
          style={{ width: "150px", height: "100%" }}
        >
          <div>File: {file.name}</div>
        </div>
      </div>

      <div
        className="col-sm-12 d-flex align-items-center"
        style={{ height: "66px", width: "120px" }}
      >
        {requestedTime ? (
          <div id="prout" className="progress" style={{ width: "100%" }}>
            <div
              className={`progress-bar progress-bar-striped ${progressStatus()}`}
              role="progressbar"
              style={{ width: `${progressPercent()}%` }}
              aria-valuenow={`${progressPercent()}`}
              aria-valuemin="0"
              aria-valuemax="100"
            ></div>
          </div>
        ) : translatedFileUrl ? (
          <a className="fw-bold" href={translatedFileUrl} download>
            Download
          </a>
        ) : (
          <SmartButton
            text="Translate"
            onClick={(e) => translate()}
            className="m-0"
          />
        )}
      </div>

      <div className="col-12 col-md d-flex align-items-center">
        <div>Requested: {requestedTime}</div>
      </div>
      <div>status: {translationStatus}</div>

      {error && (
        <div className="col-12 col-md">error: {JSON.stringify(error)}</div>
      )}

      <div className="col-12 col-md d-flex align-items-center">
        <div>
          <input
            type="checkbox"
            className="form-check-input"
            id="exampleCheck1"
          />
          <label className="form-check-label ms-2" htmlFor="exampleCheck1">
            Email to {emailAddress}
          </label>
        </div>
      </div>
    </div>
  );
};
const Status = ({
  className,
  apiKey,
  files,
  targetLanguage,
  translationModel,
  deleteOnly,
  translationRequested,
  onTranslated,
  onSelect,
}) => {
  return (
    <ul className={"list-group " + className}>
      {files.map((file, i) => {
        return (
          <StatusBar
            key={i}
            id={i}
            file={file}
            apiKey={apiKey}
            targetLanguage={targetLanguage}
            translationModel={translationModel}
            deleteOnly={deleteOnly}
            translationRequested={translationRequested}
            onTranslated={onTranslated}
            onSelect={onSelect}
          />
        );
      })}
    </ul>
  );
};

const Trial = () => {
  const remaining_credits_call = useFunction(server.get_remaining_credits);
  const [apiKey, setApiKey] = useState("ADMIN_TOKEN_REDACTED"); //todo put back to null
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [files, setFiles] = useState([]);
  const [selectedId, setSelectedId] = useState(0); // Holds the index, not the file
  const [sourceFileUrl, setSourceFileUrl] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [translationModel, setTranslationModel] = useState("google");
  const [deleteOnly, setDeleteOnly] = useState(false);
  const [translationRequested, setTranslationRequested] = useState(false);

  useEffect(() => {
    if (apiKey) remaining_credits_call.launch(apiKey);
  }, [apiKey]); // Only depend on `api`

  const isImage = (file = null) => {
    return ((file || files[selectedId])?.type || "").includes("image/");
  };

  useEffect(() => {
    setTranslatedFileUrl(null);
    setError(null);
    setLoading(false);
  }, [targetLanguage, translationModel, apiKey]);

  useEffect(() => {
    const queryParameters = new URLSearchParams(window.location.search);
    const key = queryParameters.get("key");
    if (key) setApiKey(key);
  }, []);

  useEffect(() => {
    if (files[selectedId]) {
      let url = window.URL.createObjectURL(files[selectedId]);
      setSourceFileUrl(url);
    }
  }, [selectedId, files]);

  const handleDrop = (newFiles) => {
    setFiles((prevFiles) => [...prevFiles, ...newFiles]);
    if (newFiles.length > 0) {
      setSelectedId(files.length);
    }
  };

  return (
    <>
      <section className="pb-0" />
      <section className="section pb-0">
        <div className="container section-title pb-0 mb-0" data-aos="fade-up">
          <h2>Translate</h2>
        </div>
      </section>

      <div className="mt-0 mb-3 row g-3 p-3 small">
        <div className="col-sm-3"></div>
        <div className="col-sm-6">
          {/* Files uploader */}
          <FileUploader
            multiple={true}
            types={FILE_FORMATS}
            maxSize={FILE_MAX_SIZE}
            onError={setError}
            onDrop={handleDrop}
          />
          {/* Delete only */}
          <div>
            <div className="my-0 row g-3">
              <div className="mx-2 form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={deleteOnly}
                  onChange={() => setDeleteOnly(!deleteOnly)}
                />
                <label className="form-check-label" htmlFor="exampleCheck1">
                  Delete Text Only
                </label>
              </div>
            </div>
          </div>
          {/* Translation model */}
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
                {TRANSLATION_MODELS.map((model) => (
                  <option key={model.serverName} value={model.serverName}>
                    {model.browserName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {/* Target Language */}
          <div className="my-0 row g-3">
            <label className="col-sm-3 col-form-label">Target Language:</label>
            <div className="col-sm-3">
              <select
                value={targetLanguage}
                className="form-select form-select-sm"
                onChange={(e) => setTargetLanguage(e.target.value)}
              >
                {js.data.map(
                  (l) =>
                    (l[translationModel] || translationModel === "openai") && (
                      <option key={l.language} value={l.language}>
                        {l.language}
                      </option>
                    )
                )}
              </select>
            </div>
          </div>
          {/* Api Key + Translate button */}
          <div className="my-0 row g-3">
            <div className="col-sm-3">
              <label className="col-form-label">Your API Key:</label>
            </div>
            <div className="col-sm-5">
              <input
                type="text"
                value={apiKey || ""}
                onChange={(e) => setApiKey(e.target.value)}
                className="form-control form-control-sm"
                placeholder="..."
              />
            </div>
            <div className="col-sm-4 pe-1">
              <SmartButton
                text="Translate"
                loading={loading}
                disabled={loading}
                onClick={() => setTranslationRequested(true)}
              >
                {remaining_credits_call.data ? (
                  <span
                    className={
                      "position-absolute top-0 start-100 translate-middle badge rounded-pill bg-" +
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
          {/* Handle credit display */}
          {remaining_credits_call.data && (
            <div className="mt-0 row g-3 fst-italic">
              {remaining_credits_call.data.remaining_credits > 1 ? (
                <div>
                  With this key, you can access{" "}
                  {remaining_credits_call.data.remaining_credits} more
                  translations before it expires.
                </div>
              ) : remaining_credits_call.data.remaining_credits === 1 ? (
                <div>
                  With this key, you can access 1 more translation before it
                  expires.
                </div>
              ) : (
                <div>
                  This key has been fully used. Please order another one.
                </div>
              )}
            </div>
          )}
          <SmartError error={error} additionalClasses="mt-3" />
          <Status
            apiKey={apiKey}
            files={files}
            targetLanguage={targetLanguage}
            translationModel={translationModel}
            deleteOnly={deleteOnly}
            translationRequested={translationRequested}
            onSelect={(id, url) => {
              setSelectedId(id);
              setTranslatedFileUrl(url);
            }}
            onTranslated={(id, url) => {
              console.log(selectedId, id, url);
              if (selectedId == id) setTranslatedFileUrl(url);
            }}
          />

          {/* Display images */}
          {isImage() && (
            <div className="my-2 row g-3">
              <div className="col-sm-6">
                <img
                  alt="Original image"
                  className="me-0 img-responsive"
                  src={sourceFileUrl}
                  style={{ width: "100%", height: "100%" }}
                />
              </div>
              <div className="col-sm-6">
                {translatedFileUrl && (
                  <img
                    alt="Translated image"
                    className="ms-0 img-responsive"
                    style={{ width: "100%", height: "100%" }}
                    src={translatedFileUrl}
                  />
                )}
              </div>
            </div>
          )}
        </div>
        <div className="col-sm-3"></div>
      </div>
    </>
  );
};

export default Trial;
