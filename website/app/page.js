
import {Hero} from './Hero'
import {Services} from './Services'
import {CallAction} from './CallAction'
import {Portfolio} from './Portfolio'
import {Pricing} from './Pricing'
import Checkout from './Checkout'
import {Faq} from './Faq'
import {Contact} from './Contact'

export default function Home() {
    return (
        <> 
<Hero/> 
      <Services/>
   <CallAction/>
      <Portfolio/>
<Pricing/>
<Checkout/>
     <Faq/>
 <Contact/>      
      </>      
)}