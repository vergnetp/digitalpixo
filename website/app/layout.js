//import "bootstrap/dist/css/bootstrap.min.css";
import "../styles/custom-bootstrap.scss";
import "../styles/globals.css";
import "../styles/menu.css";
import "../styles/footer.css";
import Script from "next/script";
import { Menu } from "./Menu";
import { Footer } from "./Footer";
import { BiArrowUpShort } from "../smart/SmartIcons";

export const metadata = {
  title:
    "Effortless Document and Image Translation Online: Automate with Our API.",
  applicationName: "DigitalPixo",
  referrer: "origin-when-cross-origin",
  description:
    "Automate your document translations from one language to another with DigitalPixo’s robust API. Translate pictures, PDFs, Word, XML, and HTML files efficiently, keeping formatting intact. Perfect for businesses needing large-scale, accurate translations.",
  keywords: ["translation", "documents", "images", "pictures"],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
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
          <BiArrowUpShort size={32}/>
        </a>
      </body>

      <Script src="assets/js/main.js" strategy="lazyOnload"></Script>
    </html>
  );
}
