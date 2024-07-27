'use client'
import { useEffect ,useState} from 'react'
import {Hero} from '../Hero'
import * as server from '../../server'


const Paid=({api_key})=>(
    <>
    <Hero/>
    <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
    <h2>Payment successful</h2>   
    <div className="my-3">
    API Key: {api_key}
    </div >
    </div>
    </section>
    </>
)

const Pending=({email})=>(
    <>
    <Hero/>
    <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
    <h2>Payment Pending</h2>   
    <div className="my-3">
        <p>
    We will send an email to {email} as soon as the payment is cleared.
    </p>
    <p>
        You can also refresh this page to check the status.
    </p>
    </div >
    </div>
    </section>
    </>
)
 const Success=()=>{
    const [session,setSession]=useState({})
useEffect(()=>{
    const id=location.search.replace('?session_id=','')
    console.log(id)
const f=async(id)=>{
    const {data,error}=await server.getSession(id)
    setSession(data)
    
    console.log(data)
}
f(id)

},[])
if (session.payment_status&&session.payment_status=='paid'){
    return(<Paid api_key={session.id}/>)
        }
        else{
            <Pending email={session.customer_details?.email}/>
        }
    }

export default Success