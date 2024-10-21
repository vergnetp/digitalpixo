"use client";
import { useTranslation } from "../lib/languages/useTranslation";
import { BiQuestionCircle } from "../smart/SmartIcons";

const FaqItem = ({ question, answer }) => (
  <div className="faq-item faq-active" data-aos="fade-up" data-aos-delay={200}>
    <BiQuestionCircle className="faq-icon bi bi-question-circle" />
    <h3>{question}</h3>
    <div className="faq-content">
      <p>{answer}</p>
    </div>
    <i className="faq-toggle bi bi-chevron-right" />
  </div>
);

export const Faq = (props) => {
  const { t } = useTranslation();
  return (
    <section id="faq-2" className="faq-2 section light-background">
      <div className="container section-title" data-aos="fade-up">
        <h2>{t("Faq")}</h2>
        <p>{t("FaqDescription")}</p>
      </div>
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-10">
            <div className="faq-container">
              <FaqItem question={t("FaqQuestion1")} answer={t("FaqAnswer1")} />
              <FaqItem question={t("FaqQuestion2")} answer={t("FaqAnswer2")} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
