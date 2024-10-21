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
        <div className="my-3 row g-3">
          <div className="col-sm-3"></div>
          <div className="col-sm-6">
            <div className="row mb-3">
              <label className="col-sm-2 col-form-label mb-2">
                {t("RegisterEmail")}
              </label>
              <div className="col-sm-6 mb-2">
                <input
                  type="text"
                  name="email"
                  onChange={(e) => {
                    reset();
                    handleInput(e);
                  }}
                  className="form-control"
                />
              </div>

              <SmartButton
                text={t("RegisterGo")}
                loading={serverWorking}
                disabled={validationError}
                className="col-sm-4 "
                onClick={(e) => {
                  if (!validateAll()) launch("Trial Pack", form.email);
                }}
              />

              <div className="col-sm-3"></div>
            </div>
            <SmartError error={validationError || serverError} />
            <SmartSuccess message={data} />
          </div>
        </div>
      </div>
    </>
  );
};

export default Register;
