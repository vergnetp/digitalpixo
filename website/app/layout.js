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
    
   <Script src="assets/js/main.js"></Script>  
 
      </html>
    );
  }