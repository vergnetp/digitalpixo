"use client";
import { useState, useEffect } from "react";
import { BiZoomIn, BiZoomOut } from "../../smart/SmartIcons";
import * as server from "../../server";
import * as utils from "../../utils";
import parse from "pptx-parser";

export const StatusBarModal = ({
  show,
  onClose,
  originalFileUrl,
  translatedFileUrl,
  originalFileName,
  translatedFileName,
}) => {
  const startZoomLevel = 1.6;
  const [zoomLevel, setZoomLevel] = useState(startZoomLevel);
  const [originalContent, setOriginalContent] = useState(null);
  const [translatedContent, setTranslatedContent] = useState(null);
  const [Mammoth, setMammoth] = useState(null);
  const [XLSX, setXLSX] = useState(null);
  const [PptxParser, setPptxParser] = useState(null);

  useEffect(() => {
    // Client-side dynamic imports

    const loadLibraries = async () => {
      if (typeof window !== "undefined") {
        const m = await import("mammoth");
        const x = await import("xlsx");
        const { default: parse } = await import("pptx-parser");
        console.log("loaded", m, x, parse);
        setMammoth(m);
        setXLSX(x);
        //setPptxParser(parse);
      }
    };

    loadLibraries();
  }, []);

  const handleZoomIn = () => {
    setZoomLevel((prevZoom) => Math.min(prevZoom + 0.2, 3)); // Cap zoom at 300%
  };

  const handleZoomOut = () => {
    setZoomLevel((prevZoom) => Math.max(prevZoom - 0.2, 0.5)); // Limit minimum zoom to 50%
  };

  const handleClose = () => {
    setZoomLevel(startZoomLevel); // Reset zoom on close
    onClose();
  };

  const readFile = async (url, filename) => {
    const response = await fetch(url);
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const fileExtension = filename.split(".").pop().toLowerCase();

    if (
      fileExtension === "pptx" ||
      fileExtension === "docx" ||
      fileExtension === "xlsx"
    ) {
      try {
        const file = new File([blob], filename, { type: blob.type });
        const result = await server.document_convert_to_pdf(file);
        console.log("convert to pdf:", result);
        const url = window?.URL.createObjectURL(result.result);
        return url;
      } catch (e) {
        return `Error converting the document to pdf: ${e}`;
      }
    } else if (fileExtension === "pdf") {
      return url;
    } else if (
      fileExtension === "html" ||
      fileExtension === "txt" ||
      fileExtension === "xml"
    ) {
      // Directly display HTML or text content
      const textContent = new TextDecoder("utf-8").decode(arrayBuffer);
      return textContent; // Return the text content
    } else if (["jpeg", "jpg", "png", "gif"].includes(fileExtension)) {
      // Display images directly
      return `<img src="${url}" alt="Image" style="max-width: 100%; height: auto; object-fit: contain;" />`;
    } else {
      return "<div>Unsupported file type.</div>";
    }
  };

  const readFileo = async (url, filename) => {
    const response = await fetch(url);
    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const fileExtension = filename.split(".").pop().toLowerCase();

    if (fileExtension === "docx") {
      const result = await Mammoth?.convertToHtml({ arrayBuffer });
      return result.value; // Return the HTML content
    } else if (fileExtension === "xlsx") {
      const workbook = XLSX?.read(arrayBuffer, { type: "array" });
      const htmlString = XLSX?.write(workbook, {
        sheet: workbook.SheetNames[0],
        type: "string",
        bookType: "html",
      });
      return htmlString; // Return the HTML content
    } else if (fileExtension === "pptx") {
      try {
        const file = new File([blob], filename, { type: blob.type });
        const data = await parse(file);
        console.log(data.slides);
        const slidesHtml = data.slides
          .map(
            (slide) => `
              <div>
                <h5>Slide ${slide.index + 1}</h5>
                <p>${slide.text?.join("<br />")}</p>
              </div>
            `
          )
          .join("");
        return slidesHtml;
      } catch (e) {
        return `Error parsing the powerpoint: ${e}`;
      }
    } else if (fileExtension === "pdf") {
      // Return a simple PDF viewer
      return `<embed src="${url}" width="100%" height="100%" type="application/pdf" style="border: none;" />`;
    } else if (
      fileExtension === "html" ||
      fileExtension === "txt" ||
      fileExtension === "xml"
    ) {
      // Directly display HTML or text content
      const textContent = new TextDecoder("utf-8").decode(arrayBuffer);
      return textContent; // Return the text content
    } else if (["jpeg", "jpg", "png", "gif"].includes(fileExtension)) {
      // Display images directly
      return `<img src="${url}" alt="Image" style="max-width: 100%; height: auto; object-fit: contain;" />`;
    } else {
      return "<div>Unsupported file type.</div>";
    }
  };

  useEffect(() => {
    if (Mammoth && XLSX) {
      if (originalFileUrl && originalFileName) {
        readFile(originalFileUrl, originalFileName).then(setOriginalContent);
      }
      if (translatedFileUrl && translatedFileName) {
        readFile(translatedFileUrl, translatedFileName).then(
          setTranslatedContent
        );
      }
    }
  }, [
    Mammoth,
    XLSX,

    originalFileUrl,
    translatedFileUrl,
    originalFileName,
    translatedFileName,
  ]);

  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div className="modal-dialog modal-dialog-centered modal-lg">
        <div
          className="modal-content"
          style={{ transform: `scale(${zoomLevel})`, maxHeight: "90vh" }}
        >
          <div className="header modal-header text-white p-3 d-flex justify-content-between align-items-center">
            <BiZoomIn
              className="bi bi-zoom-in me-3 text-white cursor-pointer"
              onClick={handleZoomIn}
              title="Zoom In"
            />
            <BiZoomOut
              className="bi bi-zoom-out text-white cursor-pointer"
              onClick={handleZoomOut}
              title="Zoom Out"
            />
            <span className="mx-auto text-center">{originalFileName}</span>
            <button
              type="button"
              className="btn-close btn-close-white ms-0"
              aria-label="Close"
              onClick={handleClose}
            ></button>
          </div>
          <div
            className="modal-body text-center"
            style={{ height: "400px", overflow: "hidden" }}
          >
            <div className="row" style={{ height: "100%" }}>
              <div
                className="col-6 p-3"
                style={{ height: "100%", padding: "10px", overflow: "hidden" }}
              >
                {originalFileName?.endsWith(".pdfo") ||
                originalFileName?.endsWith(".docx") ||
                originalFileName?.endsWith(".xlsx") ||
                originalFileName?.endsWith(".pptx") ? (
                  originalContent ? (
                    <iframe
                      src={originalContent}
                      width="100%"
                      height="100%"
                      style={{ border: "1px solid black" }}
                      title="PDF Viewer"
                    />
                  ) : (
                    <span>Loading...</span>
                  )
                ) : (
                  <div
                    dangerouslySetInnerHTML={{ __html: originalContent }}
                    style={{
                      height: "100%",
                      overflow: "auto",
                    }}
                  />
                )}
              </div>
              <div
                className="col-6 p-3"
                style={{ height: "100%", padding: "10px", overflow: "hidden" }}
              >
                {translatedFileName?.endsWith(".pdf") ||
                translatedFileName?.endsWith(".docx") ||
                translatedFileName?.endsWith(".xlsx") ||
                translatedFileName?.endsWith(".pptx") ? (
                  translatedContent ? (
                    <iframe
                      src={translatedContent}
                      width="100%"
                      height="100%"
                      style={{ border: "1px solid black" }}
                      title="PDF Viewer"
                    />
                  ) : (
                    <span>Loading...</span>
                  )
                ) : (
                  <div
                    dangerouslySetInnerHTML={{ __html: translatedContent }}
                    style={{
                      height: "100%",
                      overflow: "auto",
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const StatusBar = ({
  file,
  progress,
  translatedFileUrl,
  translatedFileName,
  language,
  error,
  onClick,
  emailAddress,
}) => {
  const [displayedLanguage, setDisplayedLanguage] = useState(language);
  const [showModal, setShowModal] = useState(false); // Modal visibility state
  const [originalFileUrl, setOriginalFileUrl] = useState(null);
  const [isClient, setIsClient] = useState(false);

  // Ensure the component renders only after mounting
  useEffect(() => {
    setIsClient(true); // This hook will always run after the component mounts
  }, []);

  // This ensures that hooks are never conditionally skipped
  useEffect(() => {
    if (!translatedFileUrl) {
      setDisplayedLanguage(language);
    }
  }, [translatedFileUrl, language]);

  useEffect(() => {
    const fileUrl = file ? window.URL.createObjectURL(file) : null;
    setOriginalFileUrl(fileUrl);

    return () => {
      if (fileUrl) {
        window.URL.revokeObjectURL(fileUrl);
      }
    };
  }, [file]);

  // Prevent rendering the component's contents before the client-side rendering has initialized
  if (!isClient) {
    return null; // Return early without rendering the rest of the component
  }

  const progressStatus = () => {
    if (error) return "bg-danger";
    if (progress < 100) return "bg-success";
    return "bg-success";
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
            src={getImage() || originalFileUrl}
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

      {/* Bootstrap Modal */}
      <StatusBarModal
        show={showModal}
        originalFileUrl={originalFileUrl}
        translatedFileUrl={translatedFileUrl}
        onClose={(e) => setShowModal(false)}
        originalFileName={file?.name}
        translatedFileName={translatedFileName}
      />
    </>
  );
};
