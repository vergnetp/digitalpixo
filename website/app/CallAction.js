"use client";
import { useTranslation } from "../lib/languages/useTranslation";
export const CallAction = (props) => {
  const { t } = useTranslation();
  return (
    <section
      id="call-to-action"
      className="call-to-action section dark-background"
    >
      <img
        loading="lazy"
        src="assets/img/cta-bg.jpg"
        alt="Nice looking building"
      />
      <div className="container">
        <div className="row" data-aos="zoom-in" data-aos-delay={100}>
          <div className="col-xl-9 text-center text-xl-start">
            <h3>{t("CallHeadline")}</h3>
            <p>{t("CallSubHeadline")}</p>
          </div>
          <div className="col-xl-3 cta-btn-container text-center">
            <a
              className="cta-btn align-middle"
              href="/register"
              title={t("CallTryItAlt")}
            >
              {t("CallTryIt")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
