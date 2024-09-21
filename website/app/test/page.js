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
const StatusBar = ({
  file,
  progress,
  translatedFileUrl,
  language,
  error,
  onClick,
  emailAddress,
}) => {
  const [displayedLanguage, setDisplayedLanguage] = useState(language);

  useEffect(() => {
    if (!translatedFileUrl) {
      setDisplayedLanguage(language);
    }
  }, [translatedFileUrl, language]); // Dependencies to check

  const progressStatus = () => {
    if (error) return "bg-danger";
    if (progress < 100) return "bg-success";
    return "bg-success";
  };

  const isImageFile = () => {
    return file.name.match(/\.(jpeg|jpg|png|gif)$/i);
  };

  const getImage = () => {
    const imageMap = {
      xl: "assets/img/extensions/excel.png",
      xm: "assets/img/extensions/xml.png",
      ht: "assets/img/extensions/html.png",
      pd: "assets/img/extensions/pdf.png",
      tx: "assets/img/extensions/text.png",
      do: "assets/img/extensions/word.png",
      pp: "assets/img/extensions/powerpoint.png",
    };

    const extension = file.name.split(".").pop().toLowerCase().slice(0, 2);
    return imageMap[extension] || null;
  };

  return (
    <div
      className="row bg-light mt-2 p-2 d-flex align-items-center"
      onClick={onClick}
    >
      {/* File Display */}
      <div className="col-sm-12 col-md-auto d-flex align-items-center">
        <img
          height="66px"
          width="66px"
          src={getImage() || window?.URL.createObjectURL(file)}
          alt="Original file"
          className="me-2"
        />
        <div
          className="d-flex align-items-center ms-2"
          style={{ width: "150px", height: "100%" }}
        >
          <div>File: {file.name}</div>
        </div>
      </div>

      {/* Progress Bar or Download Link */}
      <div
        className="col-sm-12 d-flex align-items-center"
        style={{ height: "66px", width: "160px" }}
      >
        {translatedFileUrl ? (
          <div className="col-sm-12 col-md-auto d-flex align-items-center">
            <img
              height="66px"
              width="66px"
              src={getImage() || translatedFileUrl}
              alt={`Translated ${file.name}`}
              className="me-2"
            />
            <a className="fw-bold" href={translatedFileUrl} download>
              Download
            </a>
          </div>
        ) : (
          // Progress bar for ongoing translations
          <div className="progress" style={{ width: "100%" }}>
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

      {/* Error Message */}
      {error && (
        <div className="col-12 col-md">Error: {JSON.stringify(error)}</div>
      )}
      <div className="col-12 col-md">Translate to: {displayedLanguage}</div>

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

// Trial.js
const Trial = () => {
  const remaining_credits_call = useFunction(server.get_remaining_credits);
  const [nbUses, setNbUses] = useState(0);
  const [apiKey, setApiKey] = useState("ADMIN_TOKEN_REDACTED"); //todo put back to null
  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [files, setFiles] = useState([]);
  const [fileStatuses, setFileStatuses] = useState([]); // Track progress, error, URL for each file
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [translationModel, setTranslationModel] = useState("google");
  const [deleteOnly, setDeleteOnly] = useState(false);

  useEffect(() => {
    if (apiKey) remaining_credits_call.launch(apiKey);
  }, [apiKey, nbUses]);

  const translateAllFiles = async () => {
    let newStatuses = [...fileStatuses];

    // Loop through all files to update status for new files and retry those with errors
    for (let i = 0; i < files.length; i++) {
      // If the file is new (no status yet), initialize its status
      if (i >= fileStatuses.length) {
        newStatuses.push({ progress: 0, translatedFileUrl: null, error: null });
      }
      // If the file had an error, reset its status to retry it
      else if (newStatuses[i].error) {
        newStatuses[i] = { progress: 0, translatedFileUrl: null, error: null };
      }
    }

    setFileStatuses(newStatuses); // Update file statuses for all files (new and retries)
    setLoading(true);
    setError(null);

    let remainingFiles = newStatuses.filter(
      (status) => status.translatedFileUrl === null
    ).length; // Count only files that haven't been successfully translated

    if (remainingFiles === 0) {
      setLoading(false); // If no files need processing, stop loading
      return;
    }

    const onFinish = () => {
      setNbUses((prev) => prev + 1);
      remainingFiles--; // Decrement the counter
      if (remainingFiles === 0) {
        setLoading(false); // Set loading to false when all files are done
      }
    };

    // Translate new files or those that had errors
    files.forEach((file, index) => {
      if (newStatuses[index].translatedFileUrl === null) {
        translateFile(file, index, onFinish);
      }
    });
  };

  const translateFile = async (file, index, onFinish) => {
    try {
      setFileStatuses((prevStatuses) => {
        const newStatuses = [...prevStatuses];
        newStatuses[index] = {
          ...newStatuses[index],
          progress: 0,
          error: null,
        };
        return newStatuses;
      });

      // Request translation
      const response = await server.document_request_translation(
        apiKey,
        file,
        null, // Assuming no source language is passed
        targetLanguage,
        translationModel,
        deleteOnly
      );

      // Poll the server
      pollServer(
        async () => server.document_get_translation(response.document_id), // serverFunction
        undefined,
        POLL_LATENCY,
        (attempts, result) => {
          setFileStatuses((prevStatuses) => {
            const newStatuses = [...prevStatuses];
            newStatuses[index] = {
              ...newStatuses[index],
              progress: result.progress,
            };
            return newStatuses;
          });
        },
        (result) => {
          const url = window.URL.createObjectURL(result.result);
          setFileStatuses((prevStatuses) => {
            const newStatuses = [...prevStatuses];
            newStatuses[index] = {
              ...newStatuses[index],
              translatedFileUrl: url,
              progress: 100,
            };
            return newStatuses;
          });
          onFinish(); // Call onFinish when translation is done
        },
        (errorMessage) => {
          setFileStatuses((prevStatuses) => {
            const newStatuses = [...prevStatuses];
            newStatuses[index] = {
              ...newStatuses[index],
              error: errorMessage,
              progress: 0,
            };
            return newStatuses;
          });
          onFinish(); // Call onFinish when error occurs
        }
      );
    } catch (e) {
      setFileStatuses((prevStatuses) => {
        const newStatuses = [...prevStatuses];
        newStatuses[index] = {
          ...newStatuses[index],
          error: e.message,
          progress: 0,
        };
        return newStatuses;
      });
      onFinish(); // Call onFinish in case of exception
    }
  };

  const handleDrop = (newFiles) => {
    const uniqueFiles = newFiles.map((file) => {
      // Create a new File object to ensure it’s treated as a unique file
      return new File([file], file.name, { type: file.type });
    });

    setFiles((prevFiles) => [...prevFiles, ...uniqueFiles]);
    setFileStatuses((prevStatuses) => [
      ...prevStatuses,
      ...uniqueFiles.map(() => ({
        progress: 0,
        translatedFileUrl: null,
        error: null,
      })),
    ]);
  };

  const allFilesTranslatedOrErrored = fileStatuses.every(
    (status) => status.translatedFileUrl || status.error
  );

  const resetTranslation = () => {
    setFiles([]);
    setFileStatuses([]);
  };

  return (
    <div>
      <section className="pb-0" />
      <section className="section pb-0">
        <div className="container section-title pb-0 mb-0" data-aos="fade-up">
          <h2>Translate</h2>
        </div>
      </section>

      <div className="mt-0 mb-3 row g-3 p-3 small">
        <div className="col-sm-3"></div>
        <div className="col-sm-6">
          nb uses: {nbUses}
          {/* File uploader */}
          <FileUploader
            multiple={true}
            types={FILE_FORMATS}
            maxSize={FILE_MAX_SIZE}
            onError={setError}
            onDrop={handleDrop}
          />
          {/* Delete only option */}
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
          {/* Target language */}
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
          {/* API Key + Translate button */}
          <div className="my-0 row g-3 align-items-center">
            <div className="col-sm-3">
              <label className="col-form-label mb-0">Your API Key:</label>
            </div>
            <div className="col-sm-3">
              <input
                type={showApiKey ? "text" : "password"}
                defaultValue={apiKey || ""}
                onBlur={(e) => setApiKey(e.target.value)}
                className="form-control form-control-sm"
                placeholder="..."
              />
            </div>
            <div className="col-sm-1 d-flex align-items-center">
              <div className="form-check mb-0">
                <input
                  className="form-check-input mt-1"
                  type="checkbox"
                  checked={showApiKey}
                  onChange={(e) => setShowApiKey((prev) => !prev)}
                  id="flexCheckDefault"
                />
                <label className="form-check-label" htmlFor="flexCheckDefault">
                  Show
                </label>
              </div>
            </div>
            <div className="col-sm-4 d-flex align-items-center">
              <SmartButton
                text={allFilesTranslatedOrErrored ? "Reset" : "Translate"}
                loading={loading}
                disabled={loading || !files.length}
                onClick={
                  allFilesTranslatedOrErrored
                    ? resetTranslation
                    : translateAllFiles
                }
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
          {/* Error message */}
          <SmartError error={error} additionalClasses="mt-3" />
          <div className="mt-3">
            {/* Status bars for each file */}
            {files.map((file, index) => (
              <StatusBar
                key={index}
                file={file}
                language={targetLanguage}
                progress={fileStatuses[index]?.progress}
                translatedFileUrl={fileStatuses[index]?.translatedFileUrl}
                error={fileStatuses[index]?.error}
                emailAddress={"vergnetp@yahoo.fr"}
              />
            ))}
          </div>
        </div>
        <div className="col-sm-3"></div>
      </div>
    </div>
  );
};

export default Trial;
