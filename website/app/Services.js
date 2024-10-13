"use client";
import { useEffect } from "react";
import {
  BiActivity,
  BiBoundingBoxCircles,
  BiBroadcast,
  BiCalendar4Week,
} from "../smart/SmartIcons";
import { FILE_FORMATS } from "../config/index,js";

export const Services = (props) => {
  useEffect(() => {
    import("../styles/main.css");
  }, []);
  return (
    <section id="services" className="services section light-background">
      <div className="container section-title" data-aos="fade-up">
        <h2>Services</h2>
        <p className="m-3">
          <span style={{ fontWeight: "bold" }}>
            Welcome to DigitalPixo, your ultimate solution for automated
            document translation.
          </span>
        </p>
        <p>
          Unlike basic tools like Google Translate, DigitalPixo offers a
          powerful web-based platform and API to easily translate large volumes
          of documents. Whether it's images, PDFs, Word files, XML, or HTML, we
          preserve your original formatting, ensuring a seamless and
          professional experience.
        </p>
        <h3 className="m-3">Why Choose DigitalPixo?</h3>
        <p>
          <span className="fw-bold">Versatile Formats: </span>
          Translate images, PowerPoint files, web content, and more.
        </p>
        <p>
          <span className="fw-bold">Automate Bulk Translations: </span>
          Use our platform or API to translate documents quickly, saving time
          and effort.
        </p>
        <p>
          <span className="fw-bold">Maintain Original Formatting: </span>
          We ensure your documents retain their structure and design so your
          documents stay professional.
        </p>
        <p className="mt-3">
          For businesses seeking fast, scalable, and efficient translations,
          DigitalPixo is the perfect choice. Elevate your global communication
          today!
        </p>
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
                  Picture
                </span>
              </h4>
              <p>
                Translate your images seamlessly: choose between a new image
                with translated text or one with all text removed.
              </p>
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
                  Text documents{" "}
                  {FILE_FORMATS.includes("pdf") ? "" : "(Upcoming)"}
                </span>
              </h4>
              <p>
                Translate entire{" "}
                {FILE_FORMATS.map((f) => f.toUpperCase()).join(", ")} files
                while preserving the original formatting.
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
                  Audio (Upcoming)
                </span>
              </h4>
              <p>
                Translate your audio documents and select the perfect voice to
                speak your target language.
              </p>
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
                  Video (Upcoming)
                </span>
              </h4>
              <p>
                Enhance your videos with voice translation, speaker detection,
                and seamless audio dubbing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
