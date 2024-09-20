// pollingHelper.js
export const pollTranslation = async ({
  documentId,
  maxAttempts = 100,
  latency = 5000,
  onProgress,
  onSuccess,
  onError,
}) => {
  let attempts = 0;

  const poll = async () => {
    if (attempts >= maxAttempts) {
      onError(`Translation timed out after ${maxAttempts} attempts`);
      return;
    }

    attempts++;
    try {
      const result = await server.document_get_translation(documentId);

      if (result.status === "done") {
        const url = window.URL.createObjectURL(result.result);
        onSuccess(url);
      } else {
        onProgress(attempts);
        setTimeout(poll, latency);
      }
    } catch (error) {
      onError(`Polling error: ${error.message}`);
    }
  };

  poll();
};

// useTranslation.js
import { useState } from "react";
import { pollTranslation } from "./pollingHelper";

export const useTranslation = ({
  apiKey,
  file,
  targetLanguage,
  translationModel,
  deleteOnly,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [progress, setProgress] = useState(0);

  const startTranslation = async () => {
    try {
      setLoading(true);
      setError(null);
      setProgress(0);

      const response = await server.document_request_translation(
        apiKey,
        file,
        null,
        targetLanguage,
        translationModel,
        deleteOnly
      );

      pollTranslation({
        documentId: response.document_id,
        onProgress: (attempts) => setProgress(attempts * 5),
        onSuccess: (url) => {
          setLoading(false);
          setTranslatedFileUrl(url);
        },
        onError: (errorMessage) => {
          setLoading(false);
          setError(errorMessage);
        },
      });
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
import { useTranslation } from "./useTranslation";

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
    useTranslation({
      apiKey,
      file,
      targetLanguage,
      translationModel,
      deleteOnly,
    });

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

// Trial.js
import { StatusBar } from "./StatusBar";

const Trial = () => {
  // Same logic here

  return (
    <>
      {/* FileUploader, other UI components */}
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
          if (selectedId === id) setTranslatedFileUrl(url);
        }}
      />
    </>
  );
};
