'use client'
import "bootstrap/dist/css/bootstrap.css";
import "../styles/globals.css"
import "../styles/menu.css"
import "../styles/footer.css"
import Script from "next/script";
import { useEffect } from "react";
import { Menu } from "./Menu";
import { Footer } from "./Footer";

/* export const metadata = {
  title:
    "Effortless Document and Image Translation Online: Automate with Our API.",
  applicationName: "DigitalPixo",
  referrer: "origin-when-cross-origin",
  description:
    "Automate your document translations from one language to another with DigitalPixo’s robust API. Translate pictures, PDFs, Word, XML, and HTML files efficiently, keeping formatting intact. Perfect for businesses needing large-scale, accurate translations.",
  keywords: ["translation", "documents", "images", "pictures"],
}; */


export default function RootLayout({ children }) {
  useEffect(()=>{  
    import ("bootstrap-icons/font/bootstrap-icons.css");    
  },[])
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
      <meta
        name="title"
        content="Effortless Document and Image Translation Online: Automate with Our API."
      />
      <meta
        name="description"
        content="Automate your document translations from one language to another with DigitalPixo’s robust API. Translate pictures, PDFs, Word, XML, and HTML files efficiently, keeping formatting intact. Perfect for businesses needing large-scale, accurate translations."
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
          <i className="bi bi-arrow-up-short" />
        </a>
      </body>

      <Script src="assets/js/main.js" strategy="lazyOnload"></Script>
    </html>
  );
}
