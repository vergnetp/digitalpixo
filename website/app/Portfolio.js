"use client";
import { useTranslation } from "../lib/languages/useTranslation";
import { ImageTranslationExample } from "../components/ImageTranslationExample";

export const Portfolio = (props) => {
  const { t } = useTranslation();
  return (
    <section id="portfolio" className="portfolio section">
      <div className="container section-title" data-aos="fade-up">
        <h2>{t("Examples")}</h2>
        <p>{t("ExamplesDescription")}</p>
      </div>
      {true && (
        <ImageTranslationExample
          source="assets/img/portfolio/Amazon.jpg"
          result="assets/img/portfolio/Amazon_Result.jpg"
        />
      )}
      <div className="my-3">&nbsp;</div>
      <ImageTranslationExample
        source="assets/img/portfolio/Chinese.jpg"
        result="assets/img/portfolio/Chinese_Result.jpg"
      />

      <div className="mt-3">&nbsp;</div>
      {true && (
        <ImageTranslationExample
          className="mt-3"
          source="assets/img/portfolio/Russian.jpg"
          result="assets/img/portfolio/Russian_Result.jpg"
        />
      )}
    </section>
  );
};
