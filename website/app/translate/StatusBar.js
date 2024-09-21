import { useState, useEffect } from "react";

export const StatusBar = ({
  file,
  progress,
  translatedFileUrl,
  language,
  error,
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
    const [showModal, setShowModal] = useState(false); // Modal visibility state
  
    useEffect(() => {
      if (!translatedFileUrl) {
        setDisplayedLanguage(language);
      }
    }, [translatedFileUrl, language]);
  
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
  
    const handleStatusBarClick = (e) => {
      // Avoid opening modal when clicking the download link
      if (e.target.tagName.toLowerCase() !== "a") {
        setShowModal(true);
      }
    };
  
    const closeModal = () => {
      setShowModal(false);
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
  
        {/* Bootstrap Modal */}
        {showModal && (
          <>
            <div className="modal fade show d-block" role="dialog">
              <div className="modal-dialog modal-lg" role="document">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">Original and Translated Preview</h5>
                    <button
                      type="button"
                      className="btn-close"
                      onClick={closeModal}
                      aria-label="Close"
                    ></button>
                  </div>
                  <div className="modal-body">
                    {isImageFile() ? (
                      <div className="row">
                        <div className="col-6">
                          <h5>Original</h5>
                          <img
                            src={window?.URL.createObjectURL(file)}
                            alt="Original"
                            className="img-fluid"
                          />
                        </div>
                        <div className="col-6">
                          <h5>Translated</h5>
                          {translatedFileUrl && (
                            <img
                              src={translatedFileUrl}
                              alt="Translated"
                              className="img-fluid"
                            />
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="row">
                        <div className="col-6">
                          <h5>Original Document (First Page)</h5>
                          <iframe
                            src={window?.URL.createObjectURL(file)}
                            title="Original Document"
                            width="100%"
                            height="400px"
                          />
                        </div>
                        <div className="col-6">
                          <h5>Translated Document (First Page)</h5>
                          {translatedFileUrl && (
                            <iframe
                              src={translatedFileUrl}
                              title="Translated Document"
                              width="100%"
                              height="400px"
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={closeModal}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="modal-backdrop fade show"
              onClick={closeModal}
            ></div>
          </>
        )}
      </>
    );
  };
    emailAddress,
}) => {
  const [displayedLanguage, setDisplayedLanguage] = useState(language);
  const [showModal, setShowModal] = useState(false); // Modal visibility state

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

  const handleStatusBarClick = (e) => {
    // Avoid opening modal when clicking the download link
    if (e.target.tagName.toLowerCase() !== "a") {
      setShowModal(true);
    }
  };

  const closeModal = () => {
    setShowModal(false);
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

      {/* Bootstrap Modal */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-lg" role="document">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Original and Translated Preview</h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={closeModal}
                  aria-label="Close"
                ></button>
              </div>
              <div className="modal-body">
                {isImageFile() ? (
                  <div className="row">
                    <div className="col-6">
                      <h5>Original</h5>
                      <img
                        src={window?.URL.createObjectURL(file)}
                        alt="Original"
                        className="img-fluid"
                      />
                    </div>
                    <div className="col-6">
                      <h5>Translated</h5>
                      {translatedFileUrl && (
                        <img
                          src={translatedFileUrl}
                          alt="Translated"
                          className="img-fluid"
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="row">
                    <div className="col-6">
                      <h5>Original Document (First Page)</h5>
                      <iframe
                        src={window?.URL.createObjectURL(file)}
                        title="Original Document"
                        width="100%"
                        height="400px"
                      />
                    </div>
                    <div className="col-6">
                      <h5>Translated Document (First Page)</h5>
                      {translatedFileUrl && (
                        <iframe
                          src={translatedFileUrl}
                          title="Translated Document"
                          width="100%"
                          height="400px"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeModal}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop fade show"></div>
        </div>
      )}
    </>
  );
};
