"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import * as server from "../server";
import { useFunction } from "../server";
import { useForm } from "../utils";
import { SmartError, SmartSuccess, SmartAlert, SmartButton } from "../smart";
import {
  BiChevronRight,
  BiTwitterX,
  BiFacebook,
  BiInstagram,
} from "../smart/SmartIcons";

const get_build_time = () => {
  let t = process.env.NEXT_PUBLIC_APP_BUILD_TIME;
  if (!t) return "";
  let tokens = t.split("#");
  if (tokens.length > 1) {
    t = tokens[1] + " " + tokens[0];
  }
  return t;
};

export const Footer = (props) => {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, serverError, serverWorking, launch, reset } = useFunction(
    async () => server.subscribe(form.email)
  );
  const {
    form,
    validationError,
    validationErrors,
    validateAll,
    handleInput,
    resetForm,
  } = useForm({
    email: "",
  });
  useEffect(() => {
    // Update the year when the component mounts
    setYear(new Date().getFullYear());
  }, []);
  return (
    <footer id="footer" className="footer">
      <div className="footer-newsletter">
        <div className="container">
          <div style={{ textAlign: "center", paddingBottom: "50px" }}>
            <img height={150} src="logo-black.png" alt="DigitalPixo logo" />
          </div>
          <div className="row justify-content-center text-center">
            <div className="col-lg-6">
              <h3>Join Our Newsletter</h3>
              <p>
                Subscribe to our newsletter and receive the latest news about
                our products and services!
              </p>
              <div className="php-email-form">
                <label htmlFor="email" hidden={true}>
                  Email
                </label>
                <div className="newsletter-form">
                  <input
                    id="email"
                    type="email"
                    name="email"
                    onChange={handleInput}
                  />
                  <input
                    type="submit"
                    disabled={validationError || serverWorking}
                    defaultValue="Subscribe"
                    onClick={(e) => {
                      if (!validateAll()) launch();
                    }}
                  />
                </div>

                <SmartError error={validationError || serverError} />
                {serverWorking && (
                  <SmartAlert message={"Registering.."} type="warning" />
                )}
                <SmartSuccess message={data} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="container footer-top">
        <div className="row gy-4">
          <div className="col-lg-4 col-md-6 footer-about">
            <a
              href="/"
              className="d-flex align-items-center"
              title="Link to the top of DigitalPixo landing page"
            >
              <span className="sitename">Digitalpixo</span>
            </a>
            <div className="footer-contact pt-3">
              <p>
                <strong>Email:</strong>{" "}
                <span
                  style={{ cursor: "pointer" }}
                  onClick={(e) =>
                    (window.location = "mailto:info@digitalpixo.com")
                  }
                >
                  info@digitalpixo.com
                </span>
              </p>
            </div>
          </div>
          <div className="col-lg-2 col-md-3 footer-links">
            <h4>Useful Links</h4>
            <ul>
              <li>
                <i>
                  <BiChevronRight />
                </i>{" "}
                <a href="/" title="Link to the top of DigitalPixo landing page">
                  Home
                </a>
              </li>
              <li>
                <i>
                  <BiChevronRight />
                </i>{" "}
                <a href="/#services">Services</a>
              </li>
              <li>
                <i>
                  <BiChevronRight />
                </i>{" "}
                <Link title="Link to the Term of Service page" href="tos">
                  Terms of service
                </Link>
              </li>
              <li>
                <i>
                  <BiChevronRight />
                </i>{" "}
                <Link title="Link to the Privacy page" href="privacy">
                  Privacy
                </Link>
              </li>
            </ul>
          </div>
          <div className="col-lg-4 col-md-12">
            <h4>Follow Us</h4>
            <div className="social-links d-flex">
              <a
                href="https://x.com/DigitalPixo"
                title="Link to DigitalPixo's Twitter page"
                target="_blank"
                rel="noopener noreferrer"
              >
                <BiTwitterX />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61564919715066"
                title="Link to DigitalPixo's Facebook page"
                target="_blank"
                rel="noopener noreferrer"
              >
                <BiFacebook />
              </a>
              <a
                href="https://www.instagram.com/digital_pixo/"
                title="Link to DigitalPixo's Instagram page"
                target="_blank"
                rel="noopener noreferrer"
              >
                <BiInstagram />
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="container copyright text-center mt-4">
        <p>Environment: {process.env.NEXT_PUBLIC_APP_ENV}</p>
        <p>Version: {process.env.NEXT_PUBLIC_APP_VERSION}</p>
        <p>Build time: {get_build_time()}</p>
        <p>
          © <span>{year}</span>{" "}
          <strong className="px-1 sitename">DigitaPixo</strong>{" "}
          <span> All Rights Reserved</span>
        </p>
      </div>
    </footer>
  );
};
