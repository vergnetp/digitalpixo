"use client";

if (typeof Promise.withResolvers === "undefined") {
  if (window)
    // @ts-expect-error This does not exist outside of polyfill which this is doing
    window.Promise.withResolvers = function () {
      let resolve, reject;
      const promise = new Promise((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    };
}

import React, { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf";
import "pdfjs-dist/legacy/web/pdf_viewer.css";



pdfjsLib.GlobalWorkerOptions.workerSrc = "pdf.worker.min.mjs";//"pdf.worker.mjs";

export const PDFViewer = ({
  url,
  currentPage = 1,
  style,
  onNumPages,
  onPageDimension,
}) => {
  const [pdfDoc, setPdfDoc] = useState(null);
  const viewerRef = useRef(null);

  useEffect(() => {
    if (!url) return;

    const loadingTask = pdfjsLib.getDocument(url);
    loadingTask.promise
      .then((pdf) => {
        setPdfDoc(pdf);
        onNumPages(pdf.numPages);       
        renderPage(pdf, currentPage);
      })
      .catch((error) => {
        console.error("Error loading PDF:", error);
      });
  }, [url]);

  useEffect(() => {
    if (pdfDoc) {
      renderPage(pdfDoc, currentPage);
    }
  }, [currentPage, pdfDoc]);




  const renderPage = (pdf, pageNum) => {
    if (pageNum < 1 || pageNum > pdf.numPages) {
      return;
    }

    pdf.getPage(pageNum).then((page) => {
      const viewport = page.getViewport({ scale: 1 });
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      let scale = 1;
      if (true) {
        //onPageDimension({
       //   width: viewport.width * scale,
       //   height: viewport.height * scale,
       // });
        // Set canvas dimensions based on scale
        canvas.width = viewport.width * scale;
        canvas.height = viewport.height * scale;
        canvas.style.display = "block";
        canvas.style.width = "100%";
        canvas.style.height = "100%";
      } else {
        const aspectRatio = viewport.width / viewport.height;

        const containerWidth = viewerRef.current.clientWidth;
        const containerHeight = viewerRef.current.clientHeight;

        // Limit scale to a maximum of 10% (0.1)
        scale = Math.min(
          containerWidth / viewport.width,
          containerHeight / viewport.height
        );
        scale = Math.min(scale, 1.1); // Cap the scale to a maximum of 10%

        // Set canvas dimensions based on scale
        canvas.width = viewport.width * scale;
        canvas.height = viewport.height * scale;

        // Center the canvas in its parent container using margin
        canvas.style.display = "block";
        canvas.style.margin = "auto"; // Center the canvas horizontally and vertically
        if (aspectRatio > 1) {
          canvas.style.width = "100%";
          canvas.style.height = "auto"; // Auto height for scaling
        } else {
          canvas.style.width = "auto";
          canvas.style.height = "100%"; // Auto height for scaling
        }
      }

      const renderContext = {
        canvasContext: context,
        viewport: viewport.clone({ scale }), // Adjust viewport for rendering
      };

      viewerRef.current.innerHTML = ""; // Clear previous page
      viewerRef.current.appendChild(canvas); // Append the new canvas

      page.render(renderContext).promise.catch((error) => {
        console.error("Error rendering page:", error);
      });
    });
  };

  return (
    <div
      ref={viewerRef}
      className="bg-primary"
      style={{
        ...style,
        display: "flex", // Center using flexbox
        justifyContent: "center", // Center horizontally
        alignItems: "center", // Center vertically
        width: "100%",
        height: "100%",
        
      }}
    />
  );
};
