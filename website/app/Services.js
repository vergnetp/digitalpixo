"use client";
import { useEffect } from "react";
import {
  BiActivity,
  BiBoundingBoxCircles,
  BiBroadcast,
  BiCalendar4Week,
} from "../smart/SmartIcons";
import { FILE_FORMATS } from "../config";
import { useTranslation } from "../lib/languages/useTranslation";

export const Services = (props) => {
  const { t } = useTranslation();
  useEffect(() => {
    import("../styles/main.css");
  }, []);
  return (
    <section id="services" className="services section light-background">
      <div className="container section-title" data-aos="fade-up">
        <h2>{t("Services")}</h2>
        <p className="m-3">
          <span style={{ fontWeight: "bold" }}>{t("ServicesWelcome")}</span>
        </p>
        <p>{t("ServicesDifferences")}</p>
        <h3 className="m-3">{t("ServicesWhy")}</h3>
        <p>
          <span className="fw-bold">{t("ServicesVersatile")}</span>
          {t("ServicesVersatileDescription")}
        </p>
        <p>
          <span className="fw-bold">{t("ServicesBulk")}</span>
          {t("ServicesBulkDescription")}
        </p>
        <p>
          <span className="fw-bold">{t("ServicesFormat")} </span>
          {t("ServicesFormatDescription")}
        </p>
        <p className="mt-3">{t("ServicesConclusion")}</p>
      </div>
      <div className="container">
        <div className="row gy-4">
          <div
            className="col-xl-3 col-sm-6 d-flex"
            data-aos="fade-up"
            data-aos-delay={100}
          >
            <div className="service-item position-relative">
              <div className="icon">
                <BiActivity size={36} className="bi bi-activity icon" />
              </div>
              <h4>
                <span className="stretched-link" style={{ cursor: "default" }}>
                  {t("ServicesPicture")}
                </span>
              </h4>
              <p>{t("ServicesPictureDescription")}</p>
            </div>
          </div>
          <div
            className="col-xl-3 col-sm-6 d-flex"
            data-aos="fade-up"
            data-aos-delay={200}
          >
            <div className="service-item position-relative">
              <div className="icon">
                <BiBoundingBoxCircles
                  size={36}
                  className="bi bi-bounding-box-circles icon"
                />
              </div>
              <h4>
                <span className="stretched-link" style={{ cursor: "default" }}>
                  {t("ServicesText")}{" "}
                  {FILE_FORMATS.includes("pdf") ? "" : t("ServicesUpcoming")}
                </span>
              </h4>
              <p>
                {t("ServicesTextDescription")} (
                {FILE_FORMATS.map((f) => f.toUpperCase()).join(", ")}).
              </p>
            </div>
          </div>
          <div
            className="col-xl-3 col-sm-6 d-flex"
            data-aos="fade-up"
            data-aos-delay={400}
          >
            <div className="service-item position-relative">
              <div className="icon">
                <BiBroadcast size={36} className="bi bi-broadcast icon" />
              </div>
              <h4>
                <span className="stretched-link" style={{ cursor: "default" }}>
                  {t("ServicesAudio")}
                </span>
              </h4>
              <p>{t("ServicesAudioDescription")}</p>
            </div>
          </div>
          <div
            className="col-xl-3 col-sm-6 d-flex"
            data-aos="fade-up"
            data-aos-delay={300}
          >
            <div className="service-item position-relative">
              <div className="icon">
                <BiCalendar4Week
                  size={36}
                  className="bi bi-calendar4-week icon"
                />
              </div>
              <h4>
                <span className="stretched-link" style={{ cursor: "default" }}>
                  {t("ServicesVideo")}
                </span>
              </h4>
              <p>{t("ServicesVideoDescription")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
