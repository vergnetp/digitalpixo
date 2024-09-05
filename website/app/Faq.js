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

export const Faq = (props) => (
  <section id="faq-2" className="faq-2 section light-background">
    <div className="container section-title" data-aos="fade-up">
      <h2>Frequently Asked Questions</h2>
      <p>Here are some frequently asked questions and their answers</p>
    </div>
    <div className="container">
      <div className="row justify-content-center">
        <div className="col-lg-10">
          <div className="faq-container">
            <FaqItem
              question="Is my data secured?"
              answer="All our services encrypt your data while being transferred from and to our servers. With the Pro or Business packs, your data is never saved in our servers. With the Entry pack, we might persist it in order to help with training our models."
            />
            <FaqItem
              question="How do I use your api?"
              answer="Once you purchase one of our packs, you will be provided with a Key and further instructions."
            />
          </div>
        </div>
      </div>
    </div>
  </section>
);
