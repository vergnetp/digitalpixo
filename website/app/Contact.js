"use client";
import { useTranslation } from "../lib/languages/useTranslation";
import * as server from "../server";
import * as utils from "../utils";
import { SmartError, SmartSuccess, SmartButton } from "../smart";

const ContactMap = (props) => (
  <div className="col-lg-5">
    <div className="info-wrap">
      <div className="info-item d-flex" data-aos="fade-up" data-aos-delay={200}>
        <i className="bi bi-geo-alt flex-shrink-0" />
        <div>
          <h3>Address</h3>
          <p>A108 Adam Street, New York, NY 535022</p>
        </div>
      </div>
      <div className="info-item d-flex" data-aos="fade-up" data-aos-delay={300}>
        <i className="bi bi-telephone flex-shrink-0" />
        <div>
          <h3>Call Us</h3>
          <p>+1 5589 55488 55</p>
        </div>
      </div>
      <div className="info-item d-flex" data-aos="fade-up" data-aos-delay={400}>
        <i className="bi bi-envelope flex-shrink-0" />
        <div>
          <h3>Email Us</h3>
          <p>info@example.com</p>
        </div>
      </div>
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d48389.78314118045!2d-74.006138!3d40.710059!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c25a22a3bda30d%3A0xb89d1fe6bc499443!2sDowntown%20Conference%20Center!5e0!3m2!1sen!2sus!4v1676961268712!5m2!1sen!2sus"
        frameBorder={0}
        style={{ border: 0, width: "100%", height: 270 }}
        allowFullScreen=""
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  </div>
);

export const Contact = () => {
  const { t } = useTranslation();
  const { data, serverError, serverWorking, launch, reset } =
    server.useFunction(server.sendMessage);
  const {
    form,
    validationError,
    validationErrors,
    handleInput,
    validateAll,
    resetForm,
  } = utils.useForm(
    {
      email: "",
      subject: "Email from the website contact form",
      message: "",
      name: "",
    },
    (form) => {
      let errors = {};
      Object.keys(form).forEach((k) => {
        errors[k] = utils.validateField(k, form[k], 0, 50);
      });
      errors.message = utils.validateField("Message", form.message, 1, 1000);
      return errors;
    }
  );
  const handleChange = (e) => {
    reset();
    handleInput(e);
  };
  return (
    <section id="contact" className="contact section">
      <div className="container section-title" data-aos="fade-up">
        <h2>{t("Contact")}</h2>
        <p>{t("ContactDescription")}</p>
      </div>
      <div className="container" data-aos="fade-up" data-aos-delay={100}>
        <div className="row gy-4">
          <div className="col-lg-2"></div>
          <div className="col-lg-8">
            <form
              className="php-email-form"
              data-aos="fade-up"
              data-aos-delay={200}
            >
              <div className="row gy-4">
                <div className="col-md-6">
                  <label htmlFor="email" className="pb-2">
                    {t("ContactEmail")}
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="form-control"
                    name="email"
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label htmlFor="name" className="pb-2">
                    {t("ContactName")}
                  </label>
                  <input
                    id="name"
                    type="text"
                    className="form-control"
                    name="name"
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-12">
                  <label htmlFor="subject" className="pb-2">
                    {t("ContactSubject")}
                  </label>
                  <input
                    id="subject"
                    type="text"
                    className="form-control"
                    name="subject"
                    onChange={handleChange}
                  />
                </div>
                <div className="col-md-12">
                  <label htmlFor="message" className="pb-2">
                    {t("ContactMessage")}
                  </label>
                  <textarea
                    id="message"
                    className="form-control"
                    name="message"
                    rows={10}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="col-md-12 text-center">
                  <SmartError error={validationError || serverError} />
                  <SmartSuccess message={data} />
                  <SmartButton
                    text={t("ContactSend")}
                    loading={serverWorking}
                    disabled={validationError}
                    onClick={(e) => {
                      if (!validateAll()) launch(form);
                    }}
                  />
                </div>
              </div>
            </form>
          </div>
          <div className="col-lg-2"></div>
        </div>
      </div>
    </section>
  );
};
