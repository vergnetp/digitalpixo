"use client";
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

export const metadata = {
  title: "Register with DigitalPixo",
  description: "Enter a valid email to get free access to DigitalPixo.",
};

const Register = () => {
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
      <section className="pb-0" />
      <section className="section pb-0">
        <div className="container section-title " data-aos="fade-up">
          <h2>Register</h2>
        </div>
      </section>

      <div className="container section-title ">
        <div>
          Sign up to enjoy {nbUses} free uses of our product or click{" "}
          <Link href="/translate">here</Link> if you already have a Key.
        </div>
        <div className="my-3 row g-3">
          <div className="col-sm-3"></div>
          <div className="col-sm-6">
            <div className="row mb-3">
              <label className="col-sm-2 col-form-label mb-2">Email:</label>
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
                text="Register"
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
