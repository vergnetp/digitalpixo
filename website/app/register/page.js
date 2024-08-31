"use client";
import { useState, useEffect } from "react";
import { redirect, useRouter } from "next/navigation";
import * as server from "../../server";
import { useFunction } from "../../server";
import products from "../../../config/products.json";

const nbUses =
  products.data.filter((p) => p.id === "Trial_Pack")[0]?.number_uses || 1;

const Register = () => {
  const [email, setEmail] = useState("");
  const { data, error, loading, launch } = useFunction(server.create_trial);
  const router = useRouter();
  useEffect(() => {
    //if (data) router.push("/trial?key=" + data.api_key);
  }, [data]);
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>Register</h2>
          <br />
          <div>Sign up to enjoy {nbUses} free uses of our product.</div>
          <div className="my-3 row g-3">
            <div className="col-sm-3"></div>
            <div className="col-sm-6">
              <div className="row">
                <label className="col-sm-2 col-form-label mb-2">Email:</label>
                <div className="col-sm-6 mb-2">
                  <input
                    type="text"
                    onBlur={(e) => setEmail(e.target.value)}
                    className="form-control"
                  />
                </div>
                <div className="col-sm-4 pe-1">
                  <span
                    type="submit"
                    onClick={(e) => {
                      if (!loading) launch("Trial Pack", email);
                    }}
                    className="btn-getstarted mb-3"
                  >
                    Register
                    {loading && (
                      <span
                        className="ms-2 spinner-border spinner-border-sm "
                        role="status"
                        aria-hidden="true"
                      ></span>
                    )}
                  </span>
                </div>
                <div className="col-sm-3"></div>
              </div>
              {data && (
                <div
                  className="alert alert-success mt-2"
                  dangerouslySetInnerHTML={{ __html: data }}
                />
              )}

              {error && (
                <div
                  className="alert alert-danger mt-2"
                  dangerouslySetInnerHTML={{ __html: error }}
                />
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Register;
