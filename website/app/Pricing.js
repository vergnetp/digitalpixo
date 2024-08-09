'use client'
import {useEffect} from 'react'
import { redirect } from 'next/navigation'
import * as server from '../server'
import { useFunction } from '../server'

const PricingCard=({title, price, offer, features=[], crossed=[]})=>{
 const {data, error, loading, launch}=useFunction(async()=>server.createSession(1, title))
useEffect(()=>{
  if(data&&data.url){
    redirect(data.url)
  }
},[data])
 
  return(
    <div className="pricing-item" >
    <h3>{title}</h3>
    <h4>
      <sup>$</sup>{price}<span> / {offer}</span>
    </h4>
   
    <ul>
        {features.map((f,i)=>(
      <li key={i} className={((crossed[i])?'na':'')}>
        <i className={"bi bi-"+((crossed[i])?'x':'check')} />{" "}
        <span>{f}</span>
      </li>
        ))}     
    </ul> 
    <div className="row">

    <button className={"btn btn-dark "} disabled={loading}  onClick={e=>launch()}>Order</button>
    {
      error?<span className='alert alert-danger mt-3'>{error}</span>:<></>
    } 
    </div>  
  </div>
)}


export const Pricing=()=>{
      const features=["Text Translation","Text Document Translation","Picture Translation","Priority Support","Priority Processing on the server"]
    return (
    <section id="pricing" className="pricing section light-background">
    <div className="container section-title" data-aos="fade-up">
      <h2>Pricing</h2>
      <p>
        Find the pack that suits you most
      </p>
    </div>
    <div className="container">
      <div className="row gy-4">
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={100}>
            <PricingCard title="Entry Pack" price={10} offer="100 translations"
            features={features} crossed={[false,false,false,true,true]}
          /> 
        </div>
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={200}>
        <PricingCard title="Pro Pack" price={100} offer="2,000 translations"
            features={features} crossed={[false,false,false,false,true]}
          />  
        </div>
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={300}>
        <PricingCard title="Business Pack" price={500} offer="20,000 translations"
            features={features} crossed={[false,false,false,false,false]}
           />  
        </div>
      </div>
    </div>
  </section>
)}