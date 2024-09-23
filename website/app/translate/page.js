"use client";
import { useState, useEffect } from "react";
import * as server from "../../server";
import { useFunction, pollServer } from "../../server";
import { FileUploader } from "../../lib/drag/FileUploader";
import { SmartError, SmartButton } from "../../smart";
import { StatusBar } from "./StatusBar";
import js from "../../../config/languages.json";
import {
  TRANSLATION_MODELS,
  POLL_LATENCY,
  FILE_FORMATS,
  FILE_MAX_SIZE,
} from "../../config";

const Trial = () => {
  const remaining_credits_call = useFunction(server.get_remaining_credits);
  const [nbUses, setNbUses] = useState(0);
  const [apiKey, setApiKey] = useState("ADMIN_TOKEN_REDACTED"); //todo: delete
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
      // If the file is new (no status yet), initialize its status. shoudl not be needed as already handled in the drop handler, but just in case.
      if (i >= fileStatuses.length) {
        newStatuses.push({
          progress: 0,
          translatedFile: null,
          translatedFileName: null,
          error: null,
        });
      }
      // If the file had an error, reset its status to retry it
      else if (newStatuses[i].error) {
        newStatuses[i] = {
          progress: 0,
          translatedFile: null,
          translatedFileName: null,
          error: null,
        };
      }
    }

    setFileStatuses(newStatuses); // Update file statuses for all files (new and retries)
    setLoading(true);
    setError(null);

    let remainingFiles = newStatuses.filter(
      (status) => status.translatedFile === null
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
      if (newStatuses[index].translatedFile === null) {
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
        //add email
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
          setFileStatuses((prevStatuses) => {
            const newStatuses = [...prevStatuses];
            newStatuses[index] = {
              ...newStatuses[index],
              translatedFile: result.result,
              translatedFileName: result.filename,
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
        translatedFile: null,
        error: null,
      })),
    ]);
  };

  const allFilesTranslatedOrErrored = fileStatuses.every(
    (status) => status.translatedFile || status.error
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
          {/* {JSON.stringify(files)}
          {JSON.stringify(fileStatuses)} */}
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
                originalFile={file}
                language={targetLanguage}
                progress={fileStatuses[index]?.progress}
                translatedFile={fileStatuses[index]?.translatedFile}
                translatedFileName={fileStatuses[index]?.translatedFileName}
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
