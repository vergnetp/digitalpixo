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

// pollingHelper.js
/**
 * Polls a server function repeatedly until a condition is met (i.e., the server returns `{status: 'done'}`),
 * or the maximum number of attempts is reached. Progress updates, success, and errors are handled through callbacks.
 * The server function is expected to return a JSON object with at least a `status` field, which should be 'done' when the process completes.
 *
 * @param {function} serverFunction - The asynchronous function that polls the server and returns a status object.
 * @param {number} [maxAttempts=100] - The maximum number of polling attempts before timing out. Defaults to 100.
 * @param {number} [latency=5000] - The delay in milliseconds between each polling attempt. Defaults to 5000 ms (5 seconds).
 * @param {function} onProgress - Callback function that is called on each attempt, passed the attempt number and current server response.
 * @param {function} onSuccess - Callback function that is called when the status is 'done', passed the final server result.
 * @param {function} onError - Callback function that is called if polling encounters an error or reaches the maximum attempts.
 *
 * @example
 * pollServer(
 *   serverFunction = () => server.document_get_translation('document_12345'),
 *   maxAttempts = 50,
 *   latency = 3000,
 *   onProgress = (attemptNumber, result) => console.log(`Attempt ${attemptNumber}:`, result),
 *   onSuccess =(result) => console.log(`Translation completed!`, result),
 *   onError =(error) => console.error(`Error: ${error}`)
 * );
 *
 * Logic:
 * - The function continuously polls the server function until the status field in the response is 'done' or the maximum
 *   number of attempts is reached (`maxAttempts`).
 * - On each polling attempt, if the status is still in progress, the `onProgress` callback is triggered with the current attempt number
 *   and the result returned from the server.
 * - If the status is 'done', the `onSuccess` callback is called with the final result from the server.
 * - If an error occurs during polling or the maximum attempts are reached, the `onError` callback is invoked with an error message.
 */
export const pollServer = async (
  serverFunction,
  maxAttempts = 100,
  latency = 5000,
  onProgress,
  onSuccess,
  onError
) => {
  let attempts = 0;

  const poll = async () => {
    if (attempts >= maxAttempts) {
      onError(`Polling timed out after ${maxAttempts} attempts.`);
      return;
    }

    attempts++;
    try {
      const result = await serverFunction();

      if (result.status === "done") {
        onSuccess(result);
      } else {
        onProgress(attempts, result);
        setTimeout(poll, latency);
      }
    } catch (error) {
      onError(`Polling error: ${error.message}`);
    }
  };

  poll();
};

// useTranslation.js
//import { pollTranslation } from "./pollingHelper";

/**
 * Custom hook for managing the translation of a document using an external translation service.
 * Handles the process of requesting a translation, polling for its completion, tracking progress,
 * and managing errors.
 *
 * @param {string} apiKey - The API key required to authenticate with the translation server.
 * @param {File} file - The file to be translated.
 * @param {string} targetLanguage - The target language for the translation (e.g., 'English').
 * @param {string} translationModel - The translation model to use (e.g., 'deepl', 'google', 'openai').
 * @param {boolean} deleteOnly - If true, requests only deletion of the text without translation.
 *
 * @returns {object} - An object containing:
 *   - {boolean} loading - A boolean indicating whether the translation process is in progress.
 *   - {string|null} error - The error message if an error occurs, or `null` if no error.
 *   - {number} progress - A percentage (0-100) representing the progress of the translation.
 *   - {string|null} translatedFileUrl - The URL to download the translated file, or `null` if translation is not complete.
 *   - {function} startTranslation - A function to trigger the translation process.
 *
 * @example
 * const { loading, error, progress, translatedFileUrl, startTranslation } = useTranslation(
 *   'API_KEY_HERE',
 *   selectedFile,
 *   'French',
 *   'google',
 *   false
 * );
 *
 * // Trigger translation
 * startTranslation();
 */
export const useTranslation = (
  apiKey,
  file,
  targetLanguage,
  translationModel,
  deleteOnly
) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [progress, setProgress] = useState(0);

  const startTranslation = async () => {
    try {
      setLoading(true);
      setError(null);
      setProgress(0);

      // Request translation from the server
      const response = await server.document_request_translation(
        apiKey,
        file,
        null, // Assuming no source language is passed
        targetLanguage,
        translationModel,
        deleteOnly
      );

      // Poll the server until translation is done or fails
      pollServer(
        async () => server.document_get_translation(response.document_id), // serverFunction
        undefined,
        POLL_LATENCY,
        (attempts, result) => setProgress(result.progress), // onProgress callback
        (result) => {
          setLoading(false);
          const url = window.URL.createObjectURL(result.result);
          setTranslatedFileUrl(url);
        }, // onSuccess callback
        (errorMessage) => {
          setLoading(false);
          setError(errorMessage);
        } // onError callback
      );
    } catch (e) {
      setLoading(false);
      setError(`Translation error: ${e.message}`);
    }
  };

  return {
    loading,
    error,
    progress,
    translatedFileUrl,
    startTranslation,
  };
};

// StatusBar.js
//import { useTranslation } from "./useTranslation";

const StatusBar = ({
  id,
  apiKey,
  file,
  targetLanguage,
  translationModel,
  deleteOnly,
  sendEmail,
  emailAddress,
  onSelect,
  onTranslated,
  translationRequested,
}) => {
  const { loading, error, progress, translatedFileUrl, startTranslation } =
    useTranslation(apiKey, file, targetLanguage, translationModel, deleteOnly);

  useEffect(() => {
    if (translationRequested) {
      startTranslation();
    }
  }, [translationRequested]);

  const handleClick = () => {
    onSelect(id, translatedFileUrl);
  };

  const progressStatus = () => {
    if (error) return "bg-danger";
    if (loading) return "bg-primary";
    return "bg-success";
  };

  return (
    <div
      className="row bg-light mt-2 p-2 d-flex align-items-center"
      onClick={handleClick}
    >
      {/* File Display */}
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

      {/* Progress Bar or Download Link */}
      <div
        className="col-sm-12 d-flex align-items-center"
        style={{ height: "66px", width: "120px" }}
      >
        {translatedFileUrl ? (
          <a className="fw-bold" href={translatedFileUrl} download>
            Download
          </a>
        ) : (
          <div id="prout" className="progress" style={{ width: "100%" }}>
            <div
              className={`progress-bar progress-bar-striped ${progressStatus()}`}
              role="progressbar"
              style={{ width: `${progress || 0}%` }}
              aria-valuenow={progress || 0}
              aria-valuemin="0"
              aria-valuemax="100"
            ></div>
          </div>
        )}
      </div>

      {/* Translation Details */}
      <div className="col-12 col-md d-flex align-items-center">
        <div>Requested: {file.name}</div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="col-12 col-md">error: {JSON.stringify(error)}</div>
      )}

      {/* Email Option */}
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

// Trial.js
//import { StatusBar } from "./StatusBar";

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
