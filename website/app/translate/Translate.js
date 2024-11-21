"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import { useState, useEffect } from "react";
import Link from "next/link";
import * as server from "../../server";
import { useFunction, pollServer } from "../../server";
import { FileUploader } from "../../lib/drag/FileUploader";
import { SmartError, SmartButton } from "../../smart";
import { StatusBar } from "./StatusBar";
import js from "../../../config/languages.json";
import * as utils from "../../utils";
import {
  TRANSLATION_MODELS,
  POLL_LATENCY,
  FILE_FORMATS,
  FILE_MAX_SIZE,
  SHOW_MODELS,
} from "../../config";

const DocumentTranslator = () => {
  const { t } = useTranslation();
  const remaining_credits_call = useFunction(server.get_remaining_credits);
  const [nbUses, setNbUses] = useState(0);
  const [email, setEmail] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [sendEmail, setSendEmail] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [files, setFiles] = useState([]);
  const [fileStatuses, setFileStatuses] = useState([]); // Track progress, error, URL for each file
  const [targetLanguage, setTargetLanguage] = useState("English");
  const [translationModel, setTranslationModel] = useState("google");
  const [deleteOnly, setDeleteOnly] = useState(false);

  useEffect(() => {
    let key = "";
    if (typeof window !== "undefined") {
      key = sessionStorage.getItem("api_key");
    }

    if (key) {
      setApiKey(key);
    } else {
      setApiKey(
        server.get_env() === "prod"
          ? null
          : process.env.NEXT_PUBLIC_APP_ADMIN_TOKEN?.trim()
      );
    }
  }, []);

  useEffect(() => {
    if (apiKey) remaining_credits_call.launch(apiKey);
  }, [apiKey, nbUses, files]);

  const translateAllFiles = async () => {
    let newStatuses = [...fileStatuses];

    // Loop through all files to update status for new files and retry those with errors
    for (let i = 0; i < files.length; i++) {
      // If the file is new (no status yet), initialize its status. should not be needed as already handled in the drop handler, but just in case.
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
        deleteOnly,
        fileStatuses[index].sendEmail
          ? email || remaining_credits_call.data?.email
          : null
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
        (result) => {
          setFileStatuses((prevStatuses) => {
            const newStatuses = [...prevStatuses];
            newStatuses[index] = {
              ...newStatuses[index],
              error: result.detail,
              progress: 100,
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
          error: e,
          progress: 100,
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
        sendEmail: sendEmail,
      })),
    ]);
  };

  const allFilesTranslatedOrErrored = fileStatuses.every(
    (status) => status.translatedFile || status.error
  );

  const resetTranslation = () => {
    setFiles([]);
    setFiles([null]);
    setFiles([]);
    setFileStatuses([]);
  };

  const handleToggleEmail = (index) => {
    setFileStatuses((prevStatuses) => {
      const newStatuses = [...prevStatuses];
      console.log(index, [...prevStatuses]);
      newStatuses[index] = {
        ...newStatuses[index],
        sendEmail: !prevStatuses[index].sendEmail,
      };
      return newStatuses;
    });
  };
  const handleToggleEmailAll = (checked) => {
    setSendEmail(checked);
    setFileStatuses((prevStatuses) => {
      const newStatuses = prevStatuses.map((s) => ({
        ...s,
        sendEmail: checked,
      }));
      return newStatuses;
    });
  };
  const handleCloseStatusBar = (index) => {
    setFiles((prev) => {
      const updatedFiles = [...prev];
      updatedFiles.splice(index, 1);
      return updatedFiles;
    });
    setFileStatuses((prev) => {
      const updatedStatuses = [...prev];
      updatedStatuses.splice(index, 1);
      return updatedStatuses;
    });
  };

  const cellClass = "col-xlg-1 col-lg-3 col-md-3 col-sm-6 col-12";

  return (
    <>
      <div>
        <section className="pb-0" />
        <section className="section pb-0">
          <div className="container section-title pb-0 mb-0" data-aos="fade-up">
            <h2>{t("Translate")}</h2>
          </div>
        </section>

        <div className="mt-0 mb-3 row g-3 p-3 small">
          <div className="col-sm-3"></div>
          <div className="col-sm-6">
            {/* File uploader */}
            <FileUploader
              text={t("TranslateDrop")}
              multiple={true}
              types={FILE_FORMATS}
              maxSize={FILE_MAX_SIZE}
              onError={setError}
              onDrop={handleDrop}
            />

            <div className="mt-3 row align-items-center">
              {/* Delete Only Section */}
              <div className="col-auto d-flex align-items-center">
                <div className="form-check mb-0">
                  <input
                    type="checkbox"
                    className="form-check-input mt-1"
                    checked={deleteOnly}
                    onChange={() => setDeleteOnly(!deleteOnly)}
                    id="exampleCheck1"
                  />
                  <label
                    className="form-check-label text-nowrap"
                    htmlFor="exampleCheck1"
                  >
                    {t("TranslateTextOnly")}
                  </label>
                </div>
              </div>

              {/* Email Section */}
              <div className="col-auto d-flex align-items-center">
                <div className="form-check mb-0">
                  <input
                    type="checkbox"
                    className="form-check-input mt-1"
                    defaultChecked={false}
                    onChange={(e) => handleToggleEmailAll(e.target.checked)}
                    id="exampleCheck2"
                  />
                  <label
                    className="form-check-label text-nowrap"
                    htmlFor="exampleCheck2"
                  >
                    {t("TranslateSendEmail")}
                  </label>
                </div>

                <input
                  type="text"
                  className="form-control form-control-sm ms-2"
                  value={
                    email || remaining_credits_call.data?.email + "" == "None"
                      ? ""
                      : remaining_credits_call.data?.email
                  }
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Translation model */}
            {SHOW_MODELS && (
              <div className="my-0 row g-3">
                <label
                  className="col-12 col-form-label"
                  style={{ width: "150px" }}
                >
                  {t("TranslateModel")}
                </label>
                <div className={`${cellClass}`}>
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
            )}
            {/* Target language */}
            <div className="my-0 row g-3">
              <label
                className="col-12 col-form-label"
                style={{ width: "150px" }}
              >
                {t("TranslateTarget")}
              </label>
              <div className={`${cellClass}`}>
                <select
                  value={targetLanguage}
                  className="form-select form-select-sm"
                  onChange={(e) => setTargetLanguage(e.target.value)}
                >
                  {js.data.map(
                    (l) =>
                      (l[translationModel] ||
                        translationModel === "openai") && (
                        <option key={l.language} value={l.language}>
                          {utils.capitalizeFirstLetter(t(l.language))}
                        </option>
                      )
                  )}
                </select>
              </div>
            </div>
            {/* API Key + Translate button */}
            <div className="my-0 row g-3 align-items-center">
              <label
                className="col-12 col-form-label"
                style={{ width: "150px" }}
              >
                {t("TranslateKey")}
              </label>
              <div className={`${cellClass}`}>
                <input
                  type={showApiKey ? "text" : "password"}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="form-control form-control-sm"
                  placeholder="..."
                />
              </div>
              <div className="col-auto d-flex align-items-center">
                <div className="form-check mb-0" style={{ width: "60px" }}>
                  <input
                    className="form-check-input mt-1"
                    type="checkbox"
                    checked={showApiKey}
                    onChange={(e) => setShowApiKey((prev) => !prev)}
                    id="flexCheckDefault"
                  />
                  <label
                    className="form-check-label"
                    htmlFor="flexCheckDefault"
                  >
                    {t("TranslateShow")}
                  </label>
                </div>
              </div>
              <div className="col-lg-4 col-12 d-flex align-items-center">
                <SmartButton
                  text={
                    allFilesTranslatedOrErrored
                      ? t("TranslateReset")
                      : t("Translate")
                  }
                  loading={loading}
                  disabled={loading || !files.length || !apiKey}
                  onClick={
                    allFilesTranslatedOrErrored
                      ? resetTranslation
                      : translateAllFiles
                  }
                >
                  {remaining_credits_call.data && apiKey ? (
                    <span
                      className={
                        "position-absolute top-0 start-100 translate-middle badge rounded-pill bg-" +
                        (remaining_credits_call.data.remaining_credits > 0
                          ? "success"
                          : "danger")
                      }
                    >
                      {t("TranslateLeft").replace(
                        "XXX",
                        remaining_credits_call.data.remaining_credits
                      )}
                      <span className="visually-hidden">
                        {t("TranslateLeft").replace(
                          "XXX",
                          remaining_credits_call.data.remaining_credits
                        )}
                      </span>
                    </span>
                  ) : (
                    <></>
                  )}
                </SmartButton>
              </div>
            </div>
            {/* Handle credit display */}

            <div className="mt-0 row g-3 fst-italic">
              {!apiKey && (
                <div>
                  {t("TranslateEnter1")}{" "}
                  <Link href="/register">{t("TranslateEnter2")}</Link>{" "}
                  {t("TranslateEnter3")}
                </div>
              )}
              {apiKey && remaining_credits_call.serverError && (
                <div>{t("TranslateIssue")}</div>
              )}
              {apiKey && remaining_credits_call.data?.remaining_credits > 1 && (
                <div>
                  {t("TranslateRemaining").replace(
                    "XXX",
                    remaining_credits_call.data.remaining_credits
                  )}
                </div>
              )}
              {apiKey &&
                remaining_credits_call.data?.remaining_credits === 1 && (
                  <div>{t("TranslateRemaining").replace("XXX", "1")}</div>
                )}
              {apiKey &&
                remaining_credits_call.data?.remaining_credits === 0 && (
                  <div className="alert-danger">{t("TranslateEmpty")}</div>
                )}
            </div>

            {/* Error message */}
            <SmartError
              error={apiKey && (remaining_credits_call.serverError || error)}
              additionalClasses="mt-3"
            />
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
                  emailAddress={email || remaining_credits_call.data?.email}
                  onClose={(e) => handleCloseStatusBar(index)}
                  onToggleEmail={(e) => handleToggleEmail(index)}
                  sendEmail={fileStatuses[index]?.sendEmail}
                />
              ))}
            </div>
          </div>
          <div className="col-sm-3"></div>
        </div>
      </div>
    </>
  );
};

export default DocumentTranslator;
