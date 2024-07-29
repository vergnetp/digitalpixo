import 'bootstrap/dist/css/bootstrap.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import Script from 'next/script'
import "../styles/main.css"
import {Menu} from './Menu'
import {Footer} from './Footer'


export const metadata = {
  title: 'DigitalPixo',
  applicationName: 'DigitalPixo',
  referrer: 'origin-when-cross-origin',
  keywords: ['translation', 'Picture Translation', 'Document Translation','Language Translation'], 
}

export default function RootLayout({ children }) {
  

    return (
        <html lang="en">        
        <body>
 <Menu/>
        <main className="main" >
{children}
        </main>
       <Footer/>
        <a
          href="#"
          id="scroll-top"
          className="scroll-top d-flex align-items-center justify-content-center"
        >
          <i className="bi bi-arrow-up-short" />
        </a>
        </body>

      {/*  <Script src="assets/vendor/bootstrap/js/bootstrap.bundle.min.js"></Script> 

     <script src="assets/vendor/aos/aos.js"></script>  
  <script src="assets/vendor/glightbox/js/glightbox.min.js"></script>  
  <script src="assets/vendor/swiper/swiper-bundle.min.js"></script>  
 <script src="assets/vendor/waypoints/noframework.waypoints.js"></script>
  <script src="assets/vendor/imagesloaded/imagesloaded.pkgd.min.js"></script>  
 <script src="assets/vendor/isotope-layout/isotope.pkgd.min.js"></script>  
 <Script src="assets/vendor/isotope-layout/isotope.pkgd.min.js"></Script>  */}
   <Script src="assets/js/main.js"></Script>  
  {/* <Script src="https://js.stripe.com/v3/buy-button.js"></Script>*/}
      </html>
    );
  }