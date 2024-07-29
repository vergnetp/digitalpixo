'use client'
import { useEffect ,useState} from 'react'
import Link from 'next/link'
import * as server from '../../server'

const Error=({errMsg})=>(
    <>
    <section />
 <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
 <h2>Error</h2>   
 <div className="my-3 alert alert-danger">
 {errMsg}
 </div >
 </div>
 </section>
 </>
)
const Paid=({api_key})=>(
    <>
       <section />
    <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
    <h2>Payment successful</h2>   
    <div className="my-3">
        <p>Please find below you key. We also sent to the email you populated during checkout. </p>
        <p>
    API Key: {api_key}
    </p>
    <p>Please keep this key in a secure location.</p>
    <p>You can read the <Link href="/instructions">instructions</Link> for guidance on how to use it in a request to our service.</p>
    <p>Alternatively, you can <Link href="/trial">use it</Link> in this website</p>
    </div >
    </div>
    </section>
    </>
)

const Pending=({email})=>(
    <>
       <section />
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
    const [errMsg,setErrMsg]=useState('')
useEffect(()=>{
    const id=location.search.replace('?session_id=','')
   
const f=async(id)=>{
    const {data,error}=await server.getSession(id)
    setSession(data)
    setErrMsg(error+'')
}
f(id)

},[])

if(errMsg){return <Error errMsg={errMsg}/>}
if (session.payment_status&&session.payment_status=='paid'){
    return(<Paid api_key={session.id}/>)
        }
        else{
            <Pending email={session.customer_details?.email}/>
        }
    }

export default Success