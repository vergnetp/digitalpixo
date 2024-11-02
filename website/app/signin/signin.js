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
import { SmartInput, SmartLine } from "../../smart";
import { Debug, debug } from "../../lib/debug/Debug";
import * as config from "../../config";

const login_button_size = "320px";

const Facebook_Id = "1116253043350326"; //process.env.NEXT_PUBLIC_FACEBOOK_APP_ID
const Google_Id =
  "598347000880-4bnbr9j2gd186v7jvc9ql38lf0njfk9n.apps.googleusercontent.com";

const nbUses =
  products.data.filter((p) => p.id === "Trial_Pack")[0]?.number_uses || 1;

const Signin = () => {
  const { t } = useTranslation();
  const [method, setMethod] = useState(null);
  const [socialEmail, setSocialEmail] = useState(null);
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
  const keyForm = useForm({ api_key: "" });

  const router = useRouter();
  useEffect(() => {
    if (data) debug("data changed");
    if (data && data.api_key && (method !== "email" || config.userFriendly)) {
      goTranslate(data.api_key);
    }
    if (data && !data.api_key && (method !== "email" || config.userFriendly)) {
      launch("Trial Pack", socialEmail);
    }
  }, [data]);

  const goTranslate = (api_key) => {
    debug("goTranslate called");
    if (api_key) {
      debug("will navigate to translate...");
      sessionStorage.setItem("api_key", api_key);
      //router.push("/translate");
      debug("NEW PAGE");
    } else {
      debug("goTranslate cancelled as no api_key");
    }
  };

  const handleLogin = (email, name) => {
    setSocialEmail(email);
    debug(
      `Social media login successfull for ${email} (${name}), so will create Trial pack...`
    );
    launch("Trial Pack", email);
  };

  return (
    <>
      <section />
      <Debug
        states={[
          { name: "serverWorking", value: serverWorking },
          { name: "data", value: data },
          { name: "method", value: method },
          { name: "socialEmail", value: socialEmail },
          { name: "keyForm", value: keyForm },
        ]}
      />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Sign in")}</h2>
        </div>
      </section>

      <div className="container section-title ">
        <div>{t("RegisterMessage")}</div>
        <div
          className="mt-3"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <SmartInput
            style={{ width: login_button_size }}
            type={"password"}
            name="api_key"
            onBlur={keyForm.handleInput}
            onClick={(e) => goTranslate(keyForm.form.api_key)}
            buttonLabel={t("Ok")}
            placeholder={t("TranslateKey")}
            buttonBackgroundColor={"#197BA9"}
          />
        </div>
        <div
          className="mt-0"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <SmartLine
            style={{ width: login_button_size }}
            text={t("Or Sign In")}
          />
        </div>
        <div
          className="mt-0"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <GoogleLogin
            id={Google_Id}
            loading={serverWorking && method == "google"}
            disabled={serverWorking || validationError}
            style={{ width: login_button_size }}
            buttonText={`${t("Sign in with")} Google`}
            handleLogin={(email, name) => {
              setMethod("google");
              handleLogin(email, name);
            }}
          />
        </div>
        <div
          className="mt-2"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <FacebookLogin
            id={Facebook_Id}
            loading={serverWorking && method == "facebook"}
            disabled={serverWorking || validationError}
            style={{ width: login_button_size }}
            buttonText={`${t("Sign in with")} Facebook`}
            handleLogin={(email, name) => {
              setMethod("facebook");
              handleLogin(email, name);
            }}
          />
        </div>

        <div
          className="mt-2"
          style={{ display: "flex", justifyContent: "center" }}
        >
          <SmartInput
            style={{ width: login_button_size }}
            loading={serverWorking && method == "email"}
            disabled={serverWorking || validationError}
            onBlur={handleInput}
            name="email"
            onClick={(e) => {
              setMethod("email");
              if (!validateAll()) handleLogin(form.email);
            }}
            buttonLabel={t("Sign in")}
            placeholder={t("Email")}
            buttonBackgroundColor={"#197BA9"}
          />
        </div>
        <div className="my-3 row g-3">
          <div className="col-sm-3"></div>
          <div className="col-sm-6">
            <SmartError error={validationError || serverError} />
            <SmartSuccess message={data?.message} />
          </div>
        </div>
      </div>
    </>
  );
};

export default Signin;
