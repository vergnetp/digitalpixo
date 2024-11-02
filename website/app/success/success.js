"use client";
import { useTranslation } from "../../lib/languages/useTranslation";
import { useEffect, useState } from "react";
import Link from "next/link";
import * as server from "../../server";
import { useFunction } from "../../server";

const Loading = () => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Please wait")}</h2>
          <div className="my-3 alert alert-warning">{t("Loading...")}</div>
        </div>
      </section>
    </>
  );
};

const Error = ({ errMsg }) => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Error")}</h2>
          <div className="my-3 alert alert-danger">{errMsg}</div>
        </div>
      </section>
    </>
  );
};

const Paid = ({ api_key }) => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Success1")}</h2>
          <div className="my-3">
            <p className="mt-2">{t("Success2")}</p>
            <p className="mt-2">{t("Success3")}</p>
            <p className="mt-3 alert alert-success">
              {t("Success4")}: {api_key}
            </p>
            <p className="mt-3">
              {t("Success5")} <Link href="/instructions">{t("Success6")}</Link>
            </p>
            <p className="mt-2">
              {t("Success7")} <Link href={"/translate"}>{t("Success8")}</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
};

const Pending = ({ email }) => {
  const { t } = useTranslation();
  return (
    <>
      <section />
      <section className="section">
        <div className="container section-title pb-0" data-aos="fade-up">
          <h2>{t("Success9")}</h2>
          <div className="my-3">
            <p>{t("Success10")}</p>
            <p>{t("Success11")}</p>
          </div>
        </div>
      </section>
    </>
  );
};
const Success = () => {
  const [api, setApi] = useState(null);
  const { data, error, loading, launch } = useFunction(async () => {
    const id = location.search.replace("?session_id=", "");
    let session = await server.getSession(id);
    setApi(session.api_key);
    sessionStorage.setItem("api_key", session.api_key);
    return session;
  });
  useEffect(() => {
    launch();
  }, []);
  if (loading || (!error && !data)) return <Loading />;
  if (error) {
    return <Error errMsg={error + ""} />;
  }
  if (api || (data?.payment_status && data?.payment_status == "paid")) {
    return <Paid api_key={api} />;
  } else {
    <Pending email={data?.customer_details?.email} />;
  }
};

export default Success;
