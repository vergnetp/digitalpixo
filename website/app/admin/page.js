"use client";
import { useState, useEffect } from "react";
import { redirect, useRouter } from "next/navigation";
import Link from "next/link";
import * as server from "../../server";
import { useFunction } from "../../server";
import * as utils from "../../utils";
import { SmartError, SmartSuccess, SmartButton } from "../../smart";

const Admin = () => {
  const [authorized, setAuthorized] = useState(false);
  const { data, serverError, serverWorking, launch, reset } = useFunction(
    server.sendMessageTo
  );
  const {
    form,
    validationError,
    validationErrors,
    validateAll,
    handleInput,
    resetForm,
  } = utils.useForm({
    email: "",
  });
  useEffect(() => {
    if (utils.getQueryParam(window, "token") === server.get_admin_token())
      setAuthorized(true);
  }, []);
  if (!authorized) {
    return (
      <>
        {" "}
        <section className="pb-0" />
        <section className="section pb-0">
          <div className="container section-title " data-aos="fade-up">
            <h2>Not Authorized</h2>
          </div>
        </section>
      </>
    );
  }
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

export default Admin;
