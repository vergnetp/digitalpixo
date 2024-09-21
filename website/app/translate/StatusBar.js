"use client";
import { useState, useEffect } from "react";

export const StatusBar = ({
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
