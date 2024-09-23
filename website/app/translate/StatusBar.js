"use client";
import { useState, useEffect } from "react";
import {
  BiZoomIn,
  BiZoomOut,
  BiCaretRight,
  BiCaretLeft,
} from "../../smart/SmartIcons";
import { PDFContainer, PDFViewer } from "../../lib/PdfViewer";
import * as server from "../../server";
import * as utils from "../../utils";

const startZoomLevel = 1;

export const StatusBarModal = ({
  show,
  onClose,
  originalFile,
  translatedFile,
}) => {
  const [zoomLevel, setZoomLevel] = useState(startZoomLevel);
  const [originalContent, setOriginalContent] = useState(null);
  const [translatedContent, setTranslatedContent] = useState(null);
  const [error, setError] = useState(null); // Error state for failed conversions
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [width, setWidth] = useState(200);
  const [height, setHeight] = useState(300);

  // Handles zoom in and out functionality
  const handleZoom = (zoomChange) => {
    setZoomLevel(
      (prevZoom) => Math.max(0.5, Math.min(prevZoom + zoomChange, 1.1)) // Cap zoom level between 0.5 and 3
    );
  };

  // Reset zoom level and trigger modal close
  const handleClose = () => {
    setZoomLevel(startZoomLevel);
    onClose();
  };

  // Read and process file content based on type with fallback in case of failure
  const readFile = async (file, setUrl) => {
    const fileExtension = file.name.split(".").pop().toLowerCase();

    if (["html", "txt", "xml"].includes(fileExtension)) {
      const arrayBuffer = await file.arrayBuffer();
      const textContent = new TextDecoder("utf-8").decode(arrayBuffer);
      setUrl(textContent);
      return;
    } else if (["pptx", "docx", "xlsx"].includes(fileExtension)) {
      try {
        const result = await server.document_convert_to_pdf(file);
        console.log("Converted to PDF:", result);
        file = result.result; // Replace original file with converted PDF
      } catch (e) {
        console.error(`Error converting to PDF: ${e}`);
        setError(
          `Failed to convert ${file.name} to PDF. You can view the original file instead.`
        );
        setUrl(window.URL.createObjectURL(file)); // Fallback to original file
        return;
      }
    }

    const fileUrl = window.URL.createObjectURL(file);
    setUrl(fileUrl);

    return () => window.URL.revokeObjectURL(fileUrl);
  };

  // Only read files when the modal is shown
  useEffect(() => {
    if (show) {
      if (originalFile) readFile(originalFile, setOriginalContent);
      if (translatedFile) readFile(translatedFile, setTranslatedContent);
    }

    return () => {
      if (originalContent) window.URL.revokeObjectURL(originalContent);
      if (translatedContent) window.URL.revokeObjectURL(translatedContent);
    };
  }, [show, originalFile, translatedFile]);

  const renderContent = (content, fileName, currentPage, old = false) => {
    if (!content && fileName) return <span>Loading...</span>;
    if (!content) return null;
    if (error) return <div className="alert alert-danger">{error}</div>;

    if (["pdf", "docx", "xlsx", "pptx"].some((ext) => fileName.endsWith(ext))) {
      if (!old)
        return (
          <PDFViewer
            url={
              content ||
              "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf" ||
              content
            }
            currentPage={currentPage}
            style={{ width: "100%", height: "100%" }}
            onNumPages={(nb) => setNumPages((prev) => Math.max(prev, nb))}
            onPageDimension={(dim) => {
              setWidth((prev) => Math.max(prev, dim.width));
              setHeight((prev) => Math.max(prev, dim.height));
            }}
          />
        );
      return <embed src={content} style={{ width: "100%", height: "100%" }} />;
    }

    return utils.isImage(originalFile.name) ? (
      <img
        src={content}
        alt={`${fileName} preview`}
        style={{ maxWidth: "100%", height: "auto", objectFit: "contain" }}
      />
    ) : (
      <div style={{ height: "100%", overflow: "auto" }}>{content}</div>
    );
  };

  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;
  const screenAspectRatio = screenWidth / screenHeight;

  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        style={{ maxWidth: "72vw", width: "fit-content" }}
      >
        <div
          className="modal-content"
          style={{ transform: `scale(${zoomLevel})`, maxHeight: "90vh" }}
        >
          <div className="header modal-header text-white p-3 d-flex justify-content-between align-items-center">
            <BiZoomIn
              className="bi bi-zoom-in me-3 text-white cursor-pointer"
              onClick={() => handleZoom(0.2)}
              title="Zoom In"
            />
            <BiZoomOut
              className="bi bi-zoom-out text-white cursor-pointer"
              onClick={() => handleZoom(-0.2)}
              title="Zoom Out"
            />
            <span className="mx-auto text-center">{originalFile?.name}</span>
            <button
              type="button"
              className="btn-close btn-close-white ms-0"
              aria-label="Close"
              onClick={handleClose}
            ></button>
          </div>
          <div
            className="modal-body text-center"
            style={{ overflow: "scroll" }}
          >
            <div className="row" style={{ height: "100%" }}>
              <div className="row justify-content-center p-0">
                <div className="col-auto">
                  <button
                    className="btn btn-secondary btn-sm me-1"
                    style={{ fontSize: "0.5rem" }}
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(1, prev - 1))
                    }
                  >
                    <BiCaretLeft />
                  </button>

                  <button
                    className="btn btn-secondary btn-sm ms-1"
                    style={{ fontSize: "0.5rem" }}
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(numPages, prev + 1))
                    }
                  >
                    <BiCaretRight />
                  </button>
                  <div>
                    {currentPage}/{numPages}
                  </div>
                </div>
              </div>

              <div className="row" style={{ height: "100%" }}>
                <div
                  className="col-sm-6 p-3"
                  style={{
                    height: height + "px",
                    width: width + "px",
                    padding: "10px",
                    //overflow: "hidden",
                  }}
                >
                  {renderContent(
                    originalContent,
                    originalFile?.name,
                    currentPage
                  )}
                </div>
                <div
                  className="col-sm-6 p-3"
                  style={{
                    height: height + "px",
                    width: width + "px",
                    padding: "10px",
                    // overflow: "hidden",
                  }}
                >
                  {renderContent(
                    translatedContent, //todo
                    translatedFile?.name,
                    currentPage
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const StatusBar = ({
  originalFile,
  progress,
  translatedFile,
  language,
  error,
  emailAddress,
}) => {
  const [displayedLanguage, setDisplayedLanguage] = useState(language);
  const [showModal, setShowModal] = useState(false);
  const [originalFileUrl, setOriginalFileUrl] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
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
      tx: "assets/img/extensions/text.png",
      do: "assets/img/extensions/word.png",
      pp: "assets/img/extensions/powerpoint.png",
    };
    if (!file?.name) return null;
    const extension = file.name.split(".").pop().toLowerCase().slice(0, 2);
    return imageMap[extension] || null;
  };

  // Reusable function to handle object URL creation and revocation
  const handleFileUrl = (file, setUrl) => {
    if (!file) return;
    if (utils.isImage(originalFile.name)) {
      const fileUrl = window.URL.createObjectURL(file);
      setUrl(fileUrl);
      return () => {
        window.URL.revokeObjectURL(fileUrl);
      };
    } else {
      setUrl(getFileIcon(file)); // Set image based on file extension
    }
  };

  useEffect(() => {
    const cleanupOriginal = handleFileUrl(originalFile, setOriginalFileUrl);
    const cleanupTranslated = handleFileUrl(
      translatedFile,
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
    if (progress < 100) return "bg-success";
    return "bg-success";
  };

  const handleStatusBarClick = (e) => {
    if (e.target.tagName.toLowerCase() !== "a") {
      setShowModal(true);
    }
  };

  return (
    <>
      <div
        className="row bg-light mt-2 p-2 d-flex align-items-center"
        onClick={handleStatusBarClick} // Opens modal on click
      >
        {/* File Display */}
        <div className="col-sm-12 col-md-auto d-flex align-items-center">
          <img
            height="66px"
            width="66px"
            src={originalFileUrl}
            alt={`Original file - ${originalFile.name}`}
            className="me-2"
          />
          <div
            className="d-flex align-items-center ms-2"
            style={{ width: "150px", height: "100%" }}
          >
            <div>File: {originalFile.name}</div>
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
                src={translatedFileUrl}
                alt={`Translated file - ${translatedFile?.name}`}
                className="me-2"
              />
              <a className="fw-bold" href={translatedFileUrl} download>
                Download
              </a>
            </div>
          ) : (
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

        {/* Language */}
        <div className="ccol-12 col-md">
          <div className="p-2">Translation language: {displayedLanguage}</div>
        </div>
        {/* Error Message */}
        {error && (
          <div className="col-12 col-md">Error: {JSON.stringify(error)}</div>
        )}
        {/* Email Address */}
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
