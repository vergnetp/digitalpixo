import Link from "next/link";
import { ImageTranslationExample } from "../../components/ImageTranslationExample";

export const metadata = {
  title: "DigitalPixo Blog",
  description:
    "Blog topic: Translating documents such as Word, PDF, PowerPoint, and images presents unique challenges. These include maintaining the original formatting and structure, ensuring high translation accuracy, and supporting batch processing for multiple files. ",
};

const Blog = () => (
  <>
    <section />
    <section className="section">
      <div className="container section-title pb-0" data-aos="fade-up">
        <h2>Image translation</h2>
      </div>

      <div className="container  p-3">
        <div className="my-3">
          In today's interconnected world, overcoming language barriers is more
          important than ever. One exciting technology that is helping bridge
          these gaps is image language translation. This process involves
          extracting text from images and translating it into another language,
          making it easier for people to understand and communicate across
          different languages.
        </div>

        <h5>Image Language Translation</h5>
        <div className="my-3">
          Image language translation is a two-step process:
        </div>
        <div className="my-3">
          <ul>
            <li>
              <strong>Optical Character Recognition (OCR):</strong> This
              technology extracts text from an image.
            </li>
            <li>
              <strong>Text Translation:</strong> The extracted text is then
              translated into a different language.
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
          <h5>Applications of Image Language Translation</h5>
          The applications of this technology are vast and varied. Here are a
          few examples:
        </div>
        <ul>
          <li>
            <strong>Travel:</strong> Translating signs, menus, and information
            boards in foreign countries.
          </li>
          <li>
            <strong>Business:</strong> Translating product labels,
            advertisements, and documents for international markets.
          </li>
          <li>
            <strong>Education:</strong> Assisting language learners by
            translating text within images or diagrams.
          </li>
          <li>
            <strong>Accessibility:</strong> Helping individuals with visual
            impairments by translating and reading aloud text within images.
          </li>
        </ul>
        <div className="my-3">
          <h5>Conclusion</h5>
          Image language translation is a powerful tool that leverages OCR and
          translation technologies to break down language barriers. By following
          the steps outlined in this blog, you can create a basic image
          translation tool using HTML and JavaScript. This technology has the
          potential to transform how we communicate and understand different
          languages, making the world a more connected place.
        </div>
      </div>
    </section>
  </>
);
export default Blog;
