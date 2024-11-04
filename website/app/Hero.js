"use client";
import { useState, useEffect } from "react";
import "../styles/hero.css";
import { BiPlayCircle } from "../smart/SmartIcons";
import { useTranslation } from "../lib/languages/useTranslation";
import YouTube from "react-youtube";

const useYoutube = true;
const videoId = useYoutube ? "f0fw2Z0tJNw" : "x9745bg";

export const DemoModal = ({
  show,
  onClose,
  videoId,
  videoPlatform = "dailymotion",
}) => {
  const { t } = useTranslation();
  const [isSDKLoaded, setIsSDKLoaded] = useState(false);
  const [player, setPlayer] = useState(null);

  // Load Dailymotion SDK if needed
  useEffect(() => {
    if (videoPlatform === "dailymotion") {
      const loadDailymotionSDK = () => {
        if (!document.getElementById("dailymotion_script")) {
          const script = document.createElement("script");
          script.id = "dailymotion_script";
          script.src = "https://geo.dailymotion.com/libs/player.js";
          script.onload = () => setIsSDKLoaded(true);
          script.onerror = () =>
            console.error("Failed to load Dailymotion library");
          document.body.appendChild(script);
        } else {
          setIsSDKLoaded(true);
        }
      };

      loadDailymotionSDK();
    } else {
      setIsSDKLoaded(true); // For YouTube, SDK is handled by react-youtube
    }
  }, [videoPlatform]);

  // Initialize Dailymotion player when SDK is loaded and modal is shown
  useEffect(() => {
    if (isSDKLoaded && videoPlatform === "dailymotion" && show && !player) {
      window.dailymotion
        ?.createPlayer("my-dailymotion-player", {
          video: videoId,
          params: { startTime: 0, mute: false, loop: true },
        })
        .then((dmPlayer) => setPlayer(dmPlayer))
        .catch((e) => console.error(e));
    }
  }, [isSDKLoaded, show, videoPlatform]);
  useEffect(() => {
    if (show) {
      if (videoPlatform === "youtube") player?.target?.playVideo();
    }
  }, [show]);
  // Handle modal close and pause video
  const handleClose = () => {
    if (player) {
      videoPlatform === "dailymotion"
        ? player.pause()
        : player?.target?.pauseVideo();
    }
    onClose();
  };

  // YouTube onReady handler
  const onYouTubeReady = (event) => {
    setPlayer(event); // Set the YouTube player instance
  };

  // Render modal with conditional content based on video platform
  return (
    <div className={`modal ${show ? "d-block" : "d-none"}`} tabIndex="-1">
      <div
        className="modal-dialog modal-dialog-centered modal-lg"
        style={{ height: "90vh", maxHeight: "90vh" }}
      >
        <div className="modal-content">
          <div className="header modal-header text-white p-3 d-flex justify-content-between align-items-center">
            <span className="mx-auto text-center">Demo</span>
            <button
              type="button"
              className="btn-close btn-close-white ms-0"
              aria-label="Close"
              onClick={handleClose}
            ></button>
          </div>
          <div className="modal-body text-center p-0">
            {videoPlatform === "youtube" ? (
              <YouTube
                videoId={videoId} // Replace with actual YouTube video ID
                opts={{
                  height: "400",
                  width: "100%",
                  playerVars: { autoplay: 1, mute: 0, loop: 1, start: 0 },
                }}
                onReady={onYouTubeReady}
              />
            ) : (
              <div id="my-dailymotion-player">{t("HeroVideoLoading")}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const Hero = (props) => {
  const { t } = useTranslation();
  const [showDemoModal, setShowDemoModal] = useState(false);
  return (
    <section id="hero" className="hero section dark-background">
      <DemoModal
        show={showDemoModal}
        onClose={(e) => setShowDemoModal(false)}
        videoPlatform={useYoutube ? "youtube" : "dailymotion"}
        videoId={videoId}
      />
      <div className="container">
        <div className="row gy-4">
          <div
            className="col-lg-6 order-2 order-lg-1 d-flex flex-column justify-content-center"
            data-aos="zoom-out"
          >
            <h1>{t("HeroHeadline")}</h1>
            <p>
              {t("HeroSubHeadline")}
              <br />
              {t("HeroSubHeadlineEnd")}
            </p>
            <div className="d-flex">
              <a
                href="/signin"
                className="btn-get-started"
                title={t("HeroRegisterLinkAlt")}
              >
                {t("HeroTryIt")}
              </a>
              <a
                href="#"
                rel="nofollow"
                onClick={(e) => setShowDemoModal(true)}
                className="glightbox btn-watch-video d-flex align-items-center"
                title={t("HeroTryItAlt")}
                style={{ cursor: "pointer" }}
              >
                <BiPlayCircle size={32} className="me-2" />
                <span>{t("HeroWatchVideo")}</span>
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
              alt={t("HeroImgAlt")}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
