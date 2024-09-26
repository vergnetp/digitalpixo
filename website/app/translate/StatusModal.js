"use client";
import { useState, useEffect } from "react";
import {
  BiZoomIn,
  BiZoomOut,
  BiCaretRight,
  BiCaretLeft,
} from "../../smart/SmartIcons";
import { PDFViewer } from "../../lib/PdfViewer";
import * as server from "../../server";
import * as utils from "../../utils";
import { Comparator, ImageViewer } from "./Comparator";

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
  const [dim, setDim] = useState({ width: 200, height: 200 });

  // Handles zoom in and out functionality
  const handleZoom = (zoomChange) => {
    setZoomLevel(
      (prevZoom) => Math.max(0.5, Math.min(prevZoom + zoomChange, 3)) // Cap zoom level between 0.5 and 3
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

  const handleDimensions = (newDim) => {
    console.log("handleDimensions", newDim);
    setDim((prev) => ({
      width: Math.max(prev.width, newDim.width),
      height: Math.max(prev.height, newDim.height),
    }));
  };

  const renderContent = (content, fileName) => {
    if (!content && fileName) return <span>Loading...</span>;
    if (!content) return null;
    if (error) return <div className="alert alert-danger">{error}</div>;

    const isPDF = ["pdf", "docx", "xlsx", "pptx"].some((ext) =>
      fileName.endsWith(ext)
    );

    return isPDF ? (
      <PDFViewer
        url={content || "https://example.com/sample.pdf"}
        currentPage={currentPage}
        style={{ width: "100%", height: "100%" }}
        onNumPages={(nb) => setNumPages((prev) => Math.max(prev, nb))}
        onDimensions={handleDimensions}
      />
    ) : utils.isImage(fileName) ? (
      <ImageViewer
        src={content}
        alt={`${fileName} preview`}
        onDimensions={handleDimensions}
      />
    ) : (
      <div style={{ height: "100%", overflow: "auto" }}>{content}</div>
    );
  };

  const originalComponent = renderContent(originalContent, originalFile?.name);
  const translatedComponent = renderContent(
    translatedContent,
    translatedFile?.name
  );

  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        style={{ maxWidth: "98vw", width: "fit-content", overflow: "hidden" }}
      >
        <div
          className="modal-content"
          style={{ transform: `scale(${zoomLevel})` }}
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
            <span className="mx-auto text-center" style={{ maxWidth: "600px" }}>
              {originalFile?.name}
            </span>
            <button
              type="button"
              className="btn-close btn-close-white ms-0"
              aria-label="Close"
              onClick={handleClose}
            ></button>
          </div>
          <div className="modal-body text-center m-auto">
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
                  {currentPage}/{numPages} - {JSON.stringify(dim)}
                </div>
              </div>
            </div>
            <Comparator width={dim.width} height={dim.height}>
              {renderContent(originalContent, originalFile?.name)}
              {renderContent(translatedContent, translatedFile?.name)}
            </Comparator>
          </div>
        </div>
      </div>
    </div>
  );
};
