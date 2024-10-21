import React, { useEffect, useRef, useState } from "react";
import { useDragging } from "./useDragging";
//import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
//import { faUpload, faDownload } from "@fortawesome/free-solid-svg-icons";

/**
 * @param {Function} onDrop called on the drop (and if handleChanges returned true) of files (array of File ({name,size,type,lastModified}), files=>{}
 * @param {Function} onError callback if the files validation raise an error (string). Default to err=>alert(err)
 * @param {Number} maxSize The maximum aceptabe size of a given file, in MB. Default  to 5
 * @param {Boolean} multiple true if multiple files can be dropped. false otherwise. Default to false.
 * @param {Array} types Array of string with the accepted file types (['jpg','pdf']). Default to null (all accepted)
 */
export const FileUploader = ({
  text = "Drop files or click to upload",
  onDrop,
  onError = (err) => alert(err),
  maxSize = 5,
  multiple = false,
  types = null,
  children,
}) => {
  const labelRef = useRef(null);
  const inputRef = useRef(null);

  const validateFile = (file) => {
    if (
      types &&
      types.length > 0 &&
      !types
        .map((type) => type.toLowerCase())
        .includes(file.name.split(".").pop().toLowerCase())
    ) {
      onError(file.name + " - File type is not supported");
      return false;
    }
    if (maxSize && file.size / 1000 / 1000 > maxSize) {
      onError(file.name + " - File size is too big (max " + maxSize + "MB)");
      return false;
    }
    return true;
  };

  const blockEvent = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
  };
  const handleClick = (ev) => {
    ev.stopPropagation();
    if (inputRef && inputRef.current) {
      inputRef.current.click();
    }
  };

  const handleChanges = (files) => {
    let validated = true;
    if (files.length > 0) {
      for (var file of files) {
        validated = validated && validateFile(file);
      }
    } else {
      validated = validateFile(files);
    }
    return validated;
  };
  const handleInputChange = (ev) => {
    const allFiles = ev.target.files;
    let files = null;
    if (allFiles instanceof File) files = [allFiles];
    if (allFiles instanceof FileList) files = Array.from(allFiles);
    const success = handleChanges(files);
    if (onDrop && success) onDrop(files);
  };

  const dragging = useDragging(
    labelRef,
    inputRef,
    multiple,
    handleChanges,
    onDrop
  );
  return (
    <div ref={labelRef} onClick={blockEvent} style={{ cursor: "pointer" }}>
      {children ? children : <Uploader text={text} />}
      <input
        style={{ display: "none" }}
        onClick={handleClick}
        onChange={handleInputChange}
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={
          types && types.length > 0
            ? types.map((type) => `.${type.toLowerCase()}`).join(",")
            : ""
        }
      />
    </div>
  );
};

export const Uploader = ({ text = "Drop files or click to upload" }) => {
  return (
    <div
      className="my-2 p-2 rounded"
      style={{
        border: "2px dashed #92b0b3 ",
        backgroundColor: "rgb(200, 218, 223)",
      }}
    >
      <div className="mt-3 text-center" style={{ fill: "rgb(146, 176, 179)" }}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="50"
          height="25"
          viewBox="0 0 50 43"
        >
          <path d="M48.4 26.5c-.9 0-1.7.7-1.7 1.7v11.6h-43.3v-11.6c0-.9-.7-1.7-1.7-1.7s-1.7.7-1.7 1.7v13.2c0 .9.7 1.7 1.7 1.7h46.7c.9 0 1.7-.7 1.7-1.7v-13.2c0-1-.7-1.7-1.7-1.7zm-24.5 6.1c.3.3.8.5 1.2.5.4 0 .9-.2 1.2-.5l10-11.6c.7-.7.7-1.7 0-2.4s-1.7-.7-2.4 0l-7.1 8.3v-25.3c0-.9-.7-1.7-1.7-1.7s-1.7.7-1.7 1.7v25.3l-7.1-8.3c-.7-.7-1.7-.7-2.4 0s-.7 1.7 0 2.4l10 11.6z"></path>
        </svg>
      </div>
      <p
        className="mt-3 text-center fw-bold"
        style={{ color: "rgb(15, 60, 75)" }}
      >
        {text}
      </p>
    </div>
  );
};
