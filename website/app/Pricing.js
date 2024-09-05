"use client";
import * as utils from "../utils";
import { useEffect } from "react";
import { redirect } from "next/navigation";
import * as server from "../server";
import { useFunction } from "../server";
import products from "../../config/products.json";
import prices from "../../config/prices.json";
import { BiCheck, BiX } from "../smart/SmartIcons";

const PricingCard = ({ title, price, offer, features = [], crossed = [] }) => {
  const { data, error, loading, launch } = useFunction(async () =>
    server.createSession(1, title)
  );
  useEffect(() => {
    if (data && data.url) {
      redirect(data.url);
    }
  }, [data]);

  return (
    <div className="pricing-item">
      <h3>{title}</h3>
      <h4>
        <sup>$</sup>
        {price}
        <span> / {utils.formatAmount(offer)} translations</span>
      </h4>

      <ul>
      <li className="mt-1 ms-1 fwo-light fsto-italic">
          Unit Price: ${utils.formatAmount(price / offer, 2) + "/translation"}
        </li>
        {features.map((f, i) => (
          <li key={i} className={crossed[i] ? "na" : ""}>
            {crossed[i] ?<BiX/>:<BiCheck/>}
            {" "}
            <span>{f}</span>
          </li>
        ))}
       
      </ul>

      <div className="row">
        <button
          className={"btn btn-dark "}
          disabled={loading}
          onClick={(e) => launch()}
        >
          Order
        </button>
        {error ? (
          <span className="alert alert-danger mt-3">{error}</span>
        ) : (
          <></>
        )}
      </div>
    </div>
  );
};

export const Pricing = () => {
  const features = [
    "Text Translation",
    "Text Document Translation",
    "Picture Translation",
    "Priority Support",
    "Priority Processing on the server",
  ];
  return (
    <section id="pricing" className="pricing section light-background">
      <div className="container section-title" data-aos="fade-up">
        <h2>Pricing</h2>
        <p>Find the pack that suits you most</p>
      </div>
      <div className="container">
        <div className="row gy-4">
          {products.data.map(
            (product) =>
              product.name !== "Trial Pack" &&
              product.active && (
                <div
                  key={product.id}
                  className="col"
                  data-aos="zoom-in"
                  data-aos-delay={100}
                >
                  <PricingCard
                    title={product.name}
                    price={
                      prices.data.find((price) => price.product === product.id)
                        .unit_amount_decimal / 100
                    }
                    offer={product.number_uses}
                    features={products.possible_features}
                    crossed={products.possible_features.map(
                      (f) => !product.features.includes(f)
                    )}
                  />
                </div>
              )
          )}
        </div>
      </div>
    </section>
  );
};
