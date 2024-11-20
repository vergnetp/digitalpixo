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
  const [originalFileUrl, setOriginalFileUrl] = useState(null);
  const [translatedFileUrl, setTranslatedFileUrl] = useState(null);
  const [originalError, setOriginalError] = useState(null); // Error state for failed conversions
  const [translatedError, setTranslatedError] = useState(null); // Error state for failed conversions
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [dim, setDim] = useState({ width: 1, height: 1.41 });

  // Handles zoom in and out functionality
  const handleZoom = (zoomChange) => {
    setZoomLevel(
      (prevZoom) => Math.max(0.5, Math.min(prevZoom + zoomChange, 1.1)) // Cap zoom level between 0.5 and 1.1
    );
  };

  // Reset zoom level and trigger modal close
  const handleClose = () => {
    setZoomLevel(startZoomLevel);
    onClose();
  };

  // Read and process file content based on type with fallback in case of failure
  const setFileUrl = async (file, setUrl, setError) => {
    const fileExtension = file.name.split(".").pop().toLowerCase();
    if (["html", "txt", "xml"].includes(fileExtension)) {
    } else if (["pptx", "docx", "xlsx"].includes(fileExtension)) {
      try {
        const result = await server.document_convert_to_pdf(file);
        //console.log("Converted to PDF:", file.name, result);
        file = result.result; // Replace original file with converted PDF
      } catch (e) {
        console.error(`Error converting to PDF: ${e}`);
        setError(
          `Failed to convert ${file.name} to PDF. You can view the original file instead.`
        );
      }
    }
    const fileUrl = window.URL.createObjectURL(file);
    setUrl(fileUrl);
    return fileUrl;
  };

  // Only read files when the modal is shown
  useEffect(() => {
    if (show) {
      if (originalFile && !originalFileUrl)
        setFileUrl(originalFile, setOriginalFileUrl, setOriginalError);
      if (translatedFile && !translatedFileUrl)
        setFileUrl(translatedFile, setTranslatedFileUrl, setTranslatedError);
    }
    return () => {
      if (originalFileUrl) window.URL.revokeObjectURL(originalFileUrl);
      if (translatedFileUrl) window.URL.revokeObjectURL(translatedFileUrl);
    };
  }, [show, originalFile, translatedFile]);

  const handleDimensions = (newDim) => {
    //console.log("handleDimensions", newDim);
    setDim((prev) => ({
      width: Math.max(prev.width, newDim.width),
      height: Math.max(prev.height, newDim.height),
    }));
  };

  const renderViewer = (url, fileName, error) => {
    if (!url && fileName)
      return (
        <button className="btn btn-primary m-3" type="button" disabled>
          <span
            className="spinner-grow spinner-grow-sm me-3"
            role="status"
            aria-hidden="true"
          ></span>
          Converting to PDF...
        </button>
      );
    if (!url) return null;
    if (error) return <div className="alert alert-danger m-3">{error}</div>;
    const wasConvertedToPDF = ["pdf", "docx", "xlsx", "pptx"].some((ext) =>
      fileName.endsWith(ext)
    );
    if (wasConvertedToPDF)
      return (
        <PDFViewer
          url={url} //|| "https://example.com/sample.pdf"}
          currentPage={currentPage}
          style={{ width: "100%", height: "100%" }}
          onNumPages={(nb) => setNumPages((prev) => Math.max(prev, nb))}
          onDimensions={handleDimensions}
        />
      );
    if (utils.isImage(fileName))
      return (
        <ImageViewer
          src={url}
          alt={`${fileName} preview`}
          onDimensions={handleDimensions}
        />
      );
    return <iframe style={{ height: "100%", width: "100%" }} src={url} />;
  };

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
          {/*Header*/}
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

          {/*Content*/}
          <div className="modal-body text-center m-auto">
            {/*Pagination*/}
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

            {/*Previews*/}
            <Comparator width={dim.width} height={dim.height}>
              {renderViewer(originalFileUrl, originalFile?.name, originalError)}
              {renderViewer(
                translatedFileUrl,
                translatedFile?.name,
                translatedError
              )}
            </Comparator>
          </div>
        </div>
      </div>
    </div>
  );
};
