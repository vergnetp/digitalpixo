"use client";
import { useState, useEffect, useRef } from "react";
import "../styles/hero.css";
//import { PlayCircle } from "react-bootstrap-icons";
import { BiPlayCircle } from "../smart/SmartIcons";

export const DemoModal = ({ show, onClose }) => {
  const iframeRef = useRef(null);
  const handleClose = () => {
    // Send a message to stop the video playback
    if (iframeRef.current) {
      iframeRef.current.contentWindow.postMessage('{"method":"pause"}', "*");
    }
    onClose(); // Call the onClose function to close the modal
  };

  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        style={{ maxWidth: "90vw", width: "90vw", height: "90vh" }} // Adjusted dimensions
      >
        <div className="modal-content">
          {/* Header */}
          <div className="header modal-header text-white p-3 d-flex justify-content-between align-items-center">
            <span className="mx-auto text-center" style={{}}>
              Demo
            </span>
            <button
              type="button"
              className="btn-close btn-close-white ms-0"
              aria-label="Close"
              onClick={handleClose}
            ></button>
          </div>

          {/* Content */}
          <div
            className="modal-body text-center p-0" // Remove margin
            style={{ height: "80vh", overflow: "hidden" }} // Calculate height without header
          >
            {/* Dailymotion video */}
            <iframe
              ref={iframeRef}
              src="https://geo.dailymotion.com/player.html?video=x9745bg"
              style={{
                width: "100%",
                height: "100%",
                border: "none",
              }}
              allowFullScreen
              title="Dailymotion Video Player"
              allow="web-share"
            ></iframe>
          </div>
        </div>
      </div>
    </div>
  );
};

export const Hero = (props) => {
  const [showDemoModal, setShowDemoModal] = useState(false);
  return (
    <section id="hero" className="hero section dark-background">
      <DemoModal
        show={showDemoModal}
        onClose={(e) => setShowDemoModal(false)}
      />
      <div className="container">
        <div className="row gy-4">
          <div
            className="col-lg-6 order-2 order-lg-1 d-flex flex-column justify-content-center"
            data-aos="zoom-out"
          >
            <h1>Digital Languages Translations</h1>
            <p>Bridging Cultures One Document at a Time</p>
            <div className="d-flex">
              <a
                href="/register"
                className="btn-get-started"
                title="Link to the Register page"
              >
                Get Started
              </a>
              <a
                onClick={(e) => setShowDemoModal(true)}
                className="glightbox btn-watch-video d-flex align-items-center"
                title="Link to a demo video of DigitalPixo image translation service"
              >
                <BiPlayCircle size={32} className="me-2" />
                <span>Watch Video</span>
              </a>
            </div>
          </div>
          <div
            className="col-lg-6 order-1 order-lg-2 hero-img"
            data-aos="zoom-out"
            data-aos-delay={200}
          >
            <img
              srcSet="assets/img/hero-img-small.png 546w, assets/img/hero-img.png 780w"
              sizes="(max-width: 600px) 546px,
                  780px"
              src="assets/img/hero-img.png"
              className="img-fluid animated"
              alt="Business cartoon"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
