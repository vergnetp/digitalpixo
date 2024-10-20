"use client";
import { useEffect } from "react";

const GA_TRACKING_ID = "G-LFDG6EG892";
const GA_TRACKING_ID2 = "G-T3LBTMV6ZM";
const GA_TRACKING_ID3 = "AW-16745419279";

const AnalyticsTracker = () => {
  useEffect(() => {
    // Load Google Analytics script
    if (typeof window !== "undefined") {
      // Add global site tag script
      const script = document.createElement("script");
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`;
      script.async = true;
      document.head.appendChild(script);

      // Initialize gtag after script loads
      script.onload = () => {
        window.dataLayer = window.dataLayer || [];
        function gtag() {
          dataLayer.push(arguments);
        }
        gtag("js", new Date());
        gtag("config", GA_TRACKING_ID, {
          page_path: window.location.pathname,
        });
        gtag("config", GA_TRACKING_ID2, {
          page_path: window.location.pathname,
        });
        gtag("config", GA_TRACKING_ID3, {
          page_path: window.location.pathname,
        });
      };
    }
  }, []);

  useEffect(() => {
    // Track page views on client-side navigation
    const handlePageView = () => {
      if (window.gtag) {
        window.gtag("config", GA_TRACKING_ID, {
          page_path: window.location.pathname,
        });
        gtag("config", GA_TRACKING_ID2, {
          page_path: window.location.pathname,
        });
        gtag("config", GA_TRACKING_ID3, {
          page_path: window.location.pathname,
        });
      }
    };

    // Initial page load
    handlePageView();

    // Attach event listener to track page views on history changes
    window.addEventListener("popstate", handlePageView);
    return () => {
      window.removeEventListener("popstate", handlePageView);
    };
  }, []);

  return null;
};

export default AnalyticsTracker;
