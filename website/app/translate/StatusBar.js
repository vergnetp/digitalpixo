"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import { useState, useEffect } from "react";
import { BiX } from "../../smart/SmartIcons";
import { SmartError } from "../../smart";
import * as utils from "../../utils";
import { StatusBarModal } from "./StatusModal";

export const StatusBar = ({
  originalFile,
  progress,
  translatedFile,
  language,
  error,
  emailAddress,
  onClose,
  onToggleEmail,
  sendEmail,
}) => {
  const { t } = useTranslation();
  const [displayedLanguage, setDisplayedLanguage] = useState(language);
  const [showModal, setShowModal] = useState(false);
  const [originalFileIcon, setOriginalFileIcon] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [translatedFileIcon, setTranslatedFileIcon] = useState(null);
  const [isClient, setIsClient] = useState(false);

  // Ensure the component renders only after mounting
  useEffect(() => {
    setIsClient(true); // This hook will always run after the component mounts
  }, []);

  // This ensures that hooks are never conditionally skipped
  useEffect(() => {
    if (!translatedFile) {
      setDisplayedLanguage(language);
    }
  }, [translatedFile, language]);

  const getFileIcon = (file) => {
    const imageMap = {
      xl: "assets/img/extensions/excel.png",
      xm: "assets/img/extensions/xml.png",
      ht: "assets/img/extensions/html.png",
      pd: "assets/img/extensions/pdf.png",
      tx: "assets/img/extensions/txt.png",
      do: "assets/img/extensions/word.png",
      pp: "assets/img/extensions/powerpoint.png",
    };
    if (!file?.name) return null;
    const extension = file.name.split(".").pop().toLowerCase().slice(0, 2);
    return imageMap[extension] || null;
  };

  // Reusable function to handle object URL creation and revocation
  const handleFileUrl = (file, setIconUrl, setFileUrl = null) => {
    if (!file) return;
    const fileUrl = window.URL.createObjectURL(file);
    if (utils.isImage(originalFile.name)) {
      setIconUrl(fileUrl);
      if (setFileUrl) setFileUrl(fileUrl);
    } else {
      setIconUrl(getFileIcon(file)); // Set image based on file extension
      if (setFileUrl) setFileUrl(fileUrl);
    }
    return () => {
      window.URL.revokeObjectURL(fileUrl);
    };
  };

  useEffect(() => {
    const cleanupOriginal = handleFileUrl(originalFile, setOriginalFileIcon);
    const cleanupTranslated = handleFileUrl(
      translatedFile,
      setTranslatedFileIcon,
      setTranslatedFileUrl
    );
    return () => {
      if (cleanupOriginal) cleanupOriginal();
      if (cleanupTranslated) cleanupTranslated();
    };
  }, [originalFile, translatedFile]);

  // Prevent rendering the component's contents before the client-side rendering has initialized
  if (!isClient) {
    return null; // Return early without rendering the rest of the component
  }

  const progressStatus = () => {
    if (error) return "bg-danger";
    if (progress < 100) return "bg-primary";
    return "bg-success";
  };

  const handleStatusBarClick = (e) => {
    if (
      !e.target.getAttribute("data-nopreview") &&
      !e.target.classList.contains("bi-x")
    ) {
      setShowModal(true);
    }
  };

  const fixedCell = "col-12 col-lg d-flex align-items-center "; // on phones, takes full width, takes 1/12 on computer. Align the children vertically.
  const fittedCell = "col-12 col-lg-auto d-flex align-items-center "; // on phones, takes full width, fits to content on computer. Align the children vertically.
  const cellHeight = "48px";

  return (
    <>
      <div
        className="row bg-light mt-2 p-2 d-flex align-items-center"
        onClick={handleStatusBarClick} // Opens modal on click
        style={{ cursor: "pointer" }}
      >
        {/* File Display */}
        <div className={fixedCell} style={{ height: cellHeight }}>
          <img
            height={cellHeight}
            width={cellHeight}
            src={originalFileIcon}
            alt={`${t("TranslateOriginal")} - ${originalFile.name}`}
            className="me-2"
          />
          <div
            className="d-flex align-items-center ms-2"
            style={{ height: "100%" }}
          >
            <div style={{ minWidth: "150px" }}>{originalFile.name}</div>
          </div>
        </div>

        <div className={fixedCell} style={{ height: cellHeight }}>
          {translatedFileUrl || error ? (
            translatedFileUrl ? (
              <>
                <img
                  height={cellHeight}
                  width={cellHeight}
                  src={translatedFileIcon}
                  alt={`${t("TranslateTranslated")} - ${translatedFile?.name}`}
                  className="me-2"
                />
                <a
                  className=" ms-2"
                  href={translatedFileUrl}
                  data-nopreview
                  download
                >
                  {t("TranslateDownload")}
                </a>
              </>
            ) : (
              <SmartError
                error={error}
                dismissable={false}
                additionalClasses={"m-0 p-2"}
              />
            )
          ) : (
            <div className="progress" style={{ width: "160px" }}>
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

        {/* Language */}
        <div className={fixedCell} style={{ height: cellHeight }}>
          <div className="p-2">
            {t("TranslateLanguage")}:{" "}
            {utils.capitalizeFirstLetter(t(displayedLanguage))}
          </div>
        </div>

        {/* Progress Bar */}
        {/*  <div className={fixedCell} style={{ height: cellHeight }}>
          <div className="progress" style={{ width: "200px" }}>
            <div
              className={`progress-bar progress-bar-striped ${progressStatus()}`}
              role="progressbar"
              style={{ width: `${progress || 0}%` }}
              aria-valuenow={progress || 0}
              aria-valuemin="0"
              aria-valuemax="100"
            ></div>
          </div>
        </div> */}

        {/* Error Message */}

        {/* Email Address */}
        {emailAddress && (
          <div
            data-nopreview
            className={fixedCell}
            style={{ height: cellHeight }}
          >
            <div>
              <input
                type="checkbox"
                checked={sendEmail}
                data-nopreview
                className="form-check-input"
                id="exampleCheck1"
                onChange={onToggleEmail}
              />
              <label
                data-nopreview
                className="form-check-label ms-2"
                htmlFor="exampleCheck1"
              >
                {t("TranslateEmailTo")} {emailAddress}
              </label>
            </div>
          </div>
        )}

        {/* Actions */}

        <div
          className={fittedCell}
          data-nopreview
          style={{ height: cellHeight }}
        >
          <img
            className="me-1"
            width="32px"
            height="32px"
            alt={t("TranslatePreview")}
            src="assets/img/preview.png"
          />
          <BiX
            data-nopreview
            size={32}
            style={{ color: "black" }}
            onClick={onClose}
          ></BiX>
        </div>
      </div>

      {/* Modal */}
      <StatusBarModal
        show={showModal}
        onClose={() => setShowModal(false)}
        originalFile={originalFile}
        translatedFile={translatedFile}
      />
    </>
  );
};
