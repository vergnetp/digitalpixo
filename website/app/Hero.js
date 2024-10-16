"use client";
import { useState, useEffect } from "react";
import "../styles/hero.css";
import { BiPlayCircle } from "../smart/SmartIcons";

export const DemoModal = ({ show, onClose }) => {
  const [isSDKLoaded, setIsSDKLoaded] = useState(false);
  const [player, setPlayer] = useState(null);

  useEffect(() => {
    const loadDailymotionSDK = () => {
      if (!document.getElementById("dailymotion_script")) {
        const script = document.createElement("script");
        script.id = "dailymotion_script";
        script.src = "https://geo.dailymotion.com/libs/player.js";
        script.onload = () => {
          setIsSDKLoaded(true);
        };
        script.onerror = () =>
          console.error("Failed to load Dailymotion library");
        document.body.appendChild(script);
      } else {
        setIsSDKLoaded(true);
      }
    };

    loadDailymotionSDK();
  }, []);

  useEffect(() => {
    if (isSDKLoaded && !player) {
      window.dailymotion
        ?.createPlayer("my-dailymotion-player", {
          video: "x9745bg",
          params: {
            startTime: 0,
            mute: false,
            loop: true,
          },
        })
        .then((player) => {
          setPlayer(player);
        })
        .catch((e) => console.error(e));
    }
  }, [isSDKLoaded, show]);

  const handleClose = () => {
    // Pause the video when the modal is closed
    player?.pause();
    onClose(); // Close the modal
  };

  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        style={{
          height: "90vh",
          maxHeight: "90vh",
        }}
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
          >
            {/* Dailymotion video */}
            <div style={{ color: "black" }}>
              <div id="my-dailymotion-player">
                Video loading. Please close and open again..
              </div>
            </div>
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
            <h1>High-Speed Grid Document Translation</h1>
            <p>
              Translate in bulk using AI, preserve formatting, and achieve
              professional results across all file types—text, images, and more.
              <br />
              Save time and resources at a fraction of the usual cost.
            </p>
            <div className="d-flex">
              <a
                href="/register"
                className="btn-get-started"
                title="Link to the Register page"
              >
                Try it for free
              </a>
              <a
                href="#"
                rel="nofollow"
                onClick={(e) => setShowDemoModal(true)}
                className="glightbox btn-watch-video d-flex align-items-center"
                title="Link to a demo video of DigitalPixo image translation service"
                style={{ cursor: "pointer" }}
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
