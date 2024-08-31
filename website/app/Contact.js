"use client";

import { useState } from "react";
import * as server from "../server";
import { SmartError, SmartSuccess } from "../smart/SmartError";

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
  const [browserError, setBrowserError] = useState(null);
  const [form, setForm] = useState({
    email: "",
    subject: "",
    message: "",
    name: "",
  });
  const { data, error, loading, launch, reset } = server.useFunction(
    server.sendMessage
  );

  const validate = (form) => {
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    if (!form.email) return "Please enter your email if you want a response.";
    if (!emailRegex.test(form.email)) return "Email address is not valid";
    if (form.email.length > 50) return "Your email address is too long";
    if (form.subject.length > 100) return "Your subject is too long";
    if (!form.message) return "Please write a message";
    if (form.message.length > 10000) return "Your message is too long";
    return null;
  };

  const getValidationStatus = (form) => {
    const validationStatus = validate(form);
    if (validationStatus) {
      setBrowserError(new String(validationStatus));
      return false;
    } else {
      setBrowserError(null);
      return true;
    }
  };

  const resetAll = () => {
    reset();
    setBrowserError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    resetAll();
    if (getValidationStatus(form)) {
      launch(form);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setForm((prevForm) => {
      let newForm = {
        ...prevForm,
        [name]: value,
      };
      getValidationStatus(newForm);
      return newForm;
    });
  };

  const Load = <div className="alert alert-warning">Submitting...</div>;

  return (
    <section id="contact" className="contact section">
      <div className="container section-title" data-aos="fade-up">
        <h2>Contact</h2>
        <p>Please get in touch for any feedback or question</p>
      </div>
      <div className="container" data-aos="fade-up" data-aos-delay={100}>
        <div className="row gy-4">
          <div className="col-lg-2"></div>
          <div className="col-lg-8">
            <form
              className="php-email-form"
              data-aos="fade-up"
              data-aos-delay={200}
              onSubmit={handleSubmit}
            >
              <div className="row gy-4">
                <div className="col-md-6">
                  <label htmlFor="email" className="pb-2">
                    Your Email*
                  </label>
                  <input
                    type="email"
                    className="form-control"
                    name="email"
                    onBlur={handleBlur}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label htmlFor="name" className="pb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="name"
                    onBlur={handleBlur}
                  />
                </div>
                <div className="col-md-12">
                  <label htmlFor="subject" className="pb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    name="subject"
                    onBlur={handleBlur}
                  />
                </div>
                <div className="col-md-12">
                  <label htmlFor="message" className="pb-2">
                    Message*
                  </label>
                  <textarea
                    className="form-control"
                    name="message"
                    rows={10}
                    onBlur={handleBlur}
                    required
                  />
                </div>
                <div className="col-md-12 text-center">
                  <SmartError error={browserError || error} />
                  <SmartSuccess message={data} />
                  {loading && Load}
                  <button type="submit" disabled={loading}>
                    Send Message
                  </button>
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
