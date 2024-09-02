"use client";
import "bootstrap/dist/css/bootstrap.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import Script from "next/script";
import "../styles/main.css";
import { Menu } from "./Menu";
import { Footer } from "./Footer";
import { useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";

const GA_TRACKING_ID = "G-LFDG6EG892";

export const metadata = {
  title: "DigitalPixo",
  applicationName: "DigitalPixo",
  referrer: "origin-when-cross-origin",
  keywords: [
    "translation",
    "Picture Translation",
    "Document Translation",
    "Language Translation",
  ],
};

export default function RootLayout({ children }) {
  /*** GOOGLE ANALYTICS ****/
  const router = useRouter();
  useEffect(() => {
    // Function to log page views
    const handleRouteChange = (url) => {
      window.gtag("config", GA_TRACKING_ID, {
        page_path: url,
      });
    };
    // Register route change event listener
    router.events.on("routeChangeComplete", handleRouteChange);
    // Cleanup event listener on component unmount
    return () => {
      router.events.off("routeChangeComplete", handleRouteChange);
    };
  }, [router.events]);
  useEffect(() => {
    // Initial page view
    window.gtag("config", GA_TRACKING_ID, {
      page_path: window.location.pathname,
    });
  }, []);

  return (
    <html lang="en">
      <Head>
        {/* Global Site Tag (gtag.js) - Google Analytics */}
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GA_TRACKING_ID}', {
                page_path: window.location.pathname,
              });
            `,
          }}
        />
      </Head>
      <body>
        <Menu />
        <main className="main">{children}</main>
        <Footer />
        <a
          href="#"
          id="scroll-top"
          className="scroll-top d-flex align-items-center justify-content-center"
        >
          <i className="bi bi-arrow-up-short" />
        </a>
      </body>

      <Script src="assets/js/main.js"></Script>
    </html>
  );
}
