import { ImageTranslationExample } from "../components/ImageTranslationExample";

export const Portfolio = (props) => (
  <section id="portfolio" className="portfolio section">
    <div className="container section-title" data-aos="fade-up">
      <h2>Examples</h2>
      <p>
        This shows how pictures in Chinese, Russian or mixed languages would
        look like, once translated to English
      </p>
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
