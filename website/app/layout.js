import "bootstrap/dist/css/bootstrap.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import Script from "next/script";
import "../styles/main.css";
import { Menu } from "./Menu";
import { Footer } from "./Footer";

export const metadata = {
  title:
    "Effortless Document and Image Translation Online: Automate with Our API.",
  applicationName: "DigitalPixo",
  referrer: "origin-when-cross-origin",
  googlebotNews:
    "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  description:
    "Automate your document translations from one language to another with DigitalPixo’s robust API. Translate pictures, PDFs, Word, XML, and HTML files efficiently, keeping formatting intact. Perfect for businesses needing large-scale, accurate translations.",
  keywords: ["translation", "documents", "images", "pictures"],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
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
