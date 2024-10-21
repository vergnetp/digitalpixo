//import "bootstrap/dist/css/bootstrap.min.css";
import "../styles/custom-bootstrap.scss";
import "../styles/globals.css";
import "../styles/menu.css";
import "../styles/footer.css";
import Script from "next/script";
import { Menu } from "./Menu";
import { Footer } from "./Footer";
import { BiArrowUpShort } from "../smart/SmartIcons";
import * as config from "../config";
import { TranslationProvider } from "../lib/languages/useTranslation";

export const metadata = {
  title: config.title,
  applicationName: "DigitalPixo",
  referrer: "origin-when-cross-origin",
  description: config.description,
  keywords: ["translation", "documents", "images", "pictures"],
  alternates: {
    canonical: "https://www.digitalpixo.com",
  },
  openGraph: {
    title: config.title,
    description: config.description,
    url: "https://www.digitalpixo.com",
    siteName: "DigitalPixo",
    images: [
      {
        url: "https://www.digitalpixo.com/assets/img/hero-img.png",
        width: 800,
        height: 600,
        alt: "Open Graph Image Alt",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "DigitalPixo",
    site: "@digitalpixo",
    title: config.title,
    description: config.description,
    image: "https://www.digitalpixo.com/assets/img/hero-img.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <TranslationProvider>
        <meta
          name="google-site-verification"
          content="vWGOFfsmyGo4JyQpRRgQhP-x6sypRO3aQrCYvf5CTBU"
        />
        <meta
          name="googlebot-news"
          content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
        />
        <body>
          <Menu />

          <main className="main">{children}</main>

          <Footer />
          <a
            href="#"
            id="scroll-top"
            className="scroll-top d-flex align-items-center justify-content-center"
            title="Link to the top of this page"
          >
            <BiArrowUpShort size={32} />
          </a>
        </body>

        <Script src="assets/js/main.js" strategy="lazyOnload"></Script>
      </TranslationProvider>
    </html>
  );
}
