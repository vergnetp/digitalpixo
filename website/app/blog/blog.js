"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import Link from "next/link";
import { ImageTranslationExample } from "../../components/ImageTranslationExample";

export const metadata = {
  title: "DigitalPixo Blog",
  description:
    "Blog topic: Translating documents such as Word, PDF, PowerPoint, and images presents unique challenges. These include maintaining the original formatting and structure, ensuring high translation accuracy, and supporting batch processing for multiple files. ",
};

const Blog = () => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Blog1")}</h2>
        </div>

        <div className="container  p-3">
          <div className="my-3">{t("Blog2")}</div>

          <h5>{t("Blog3")}</h5>
          <div className="my-3">{t("Blog4")}</div>
          <div className="my-3">
            <ul>
              <li>
                <strong>{t("Blog5")}</strong> {t("Blog6")}
              </li>
              <li>
                <strong>{t("Blog7")}</strong> {t("Blog8")}
              </li>
            </ul>
          </div>
          <br />
          <div className="my-3">
            <ImageTranslationExample
              source="assets/img/portfolio/Chinese.jpg"
              result="assets/img/portfolio/Chinese_Result.jpg"
            />
          </div>

          <div className="my-3">
            <h5>{t("Blog9")}</h5>
            {t("Blog10")}
          </div>
          <ul>
            <li>
              <strong>{t("Blog11")}</strong> {t("Blog12")}
            </li>
            <li>
              <strong>{t("Blog13")}</strong> {t("Blog14")}
            </li>
            <li>
              <strong>{t("Blog15")}</strong> {t("Blog16")}
            </li>
            <li>
              <strong>{t("Blog17")}</strong> {t("Blog18")}
            </li>
          </ul>
          <div className="my-3">
            <h5>{t("Blog19")}</h5>
            {t("Blog20")}
          </div>
        </div>
      </section>
    </>
  );
};
export default Blog;
