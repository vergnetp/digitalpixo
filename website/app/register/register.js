"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import { useState, useEffect } from "react";
import { redirect, useRouter } from "next/navigation";
import Link from "next/link";
import * as server from "../../server";
import { useFunction } from "../../server";
import { useForm } from "../../utils";
import { SmartError, SmartSuccess, SmartButton } from "../../smart";
import products from "../../../config/products.json";
import { GoogleLogin, FacebookLogin } from "../../lib/logins";
import "../../styles/horizontalline.css";

const login_button_size = "280px";

const Facebook_Id = "1116253043350326"; //process.env.NEXT_PUBLIC_FACEBOOK_APP_ID
const Google_Id =
  "598347000880-4bnbr9j2gd186v7jvc9ql38lf0njfk9n.apps.googleusercontent.com";

const HorizontalLine = () => {
  return (
    <div className="line-container" style={{ width: login_button_size }}>
      <hr className="line" />
      <span className="line-text">Or</span>
      <hr className="line" />
    </div>
  );
};

const nbUses =
  products.data.filter((p) => p.id === "Trial_Pack")[0]?.number_uses || 1;

const Register = () => {
  const { t } = useTranslation();
  const { data, serverError, serverWorking, launch, reset } = useFunction(
    server.create_trial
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
  const router = useRouter();
  useEffect(() => {
    //if (data) router.push("/trial?key=" + data.api_key);
  }, [data]);

  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Register")}</h2>
        </div>
      </section>

      <div className="container section-title ">
        <div>
          {t("RegisterDescription1")}{" "}
          <Link href="/translate">{t("RegisterDescription2")}</Link>{" "}
          {t("RegisterDescription3")}
        </div>
        <div
          className="mt-3"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <GoogleLogin
            id={Google_Id}
            buttonText={`${t("Sign in with")} Google`}
          />
        </div>
        <div
          className="mt-2"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <FacebookLogin
            id={Facebook_Id}
            buttonText={`${t("Sign in with")} Facebook`}
          />
        </div>
        <div
          className="mt-0"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <HorizontalLine />
        </div>
        <div
          className="mt-0"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <input
            placeholder={t("Email")}
            type="text"
            name="email"
            onChange={(e) => {
              reset();
              handleInput(e);
            }}
            className="form-control"
            style={{ width: login_button_size }}
          />
        </div>
        <div
          className="mt-2"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <SmartButton
            text={t("Sign in with Email")}
            loading={serverWorking}
            disabled={validationError}
            innerClassName="btn background-getstarted"
            onClick={(e) => {
              if (!validateAll()) launch("Trial Pack", form.email);
            }}
            style={{ width: login_button_size }}
          />
        </div>
        <div className="my-3 row g-3">
          <div className="col-sm-3"></div>
          <div className="col-sm-6">
            <SmartError error={validationError || serverError} />
            <SmartSuccess message={data} />
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;
