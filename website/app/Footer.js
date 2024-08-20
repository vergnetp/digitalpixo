'use client'
import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import * as server from '../server'
import {useFunction} from '../server'

const get_build_time = ()=>{
  let t=process.env.NEXT_PUBLIC_APP_BUILD_TIME
  if (!t)return ''
  let tokens=t.split('#')
  if (tokens.length>1){
    t=tokens[1]+' '+tokens[0]
  }
  return t
}

export const Footer=props=>{
  const emailer = useRef()  
  const [changing, setChanging] = useState(false)
  const {data, error, loading, launch} = useFunction(async()=>server.subscribe(emailer.current.value))
  //useEffect(()=>{setEmail(null)},[data, error])
  return(   
    
    <footer id="footer" className="footer">
    <div className="footer-newsletter">
      <div className="container">
        <div className="row justify-content-center text-center">
          <div className="col-lg-6">
            <h4>Join Our Newsletter</h4>
            <p>
              Subscribe to our newsletter and receive the latest news about our
              products and services!
            </p>
            <div className="php-email-form">
              <div className="newsletter-form">
                <input ref={emailer} type="email" name="email" onChange={e=>setChanging(true)} />
                <input type="submit" disabled={loading} defaultValue="Subscribe" onClick={e=>{setChanging(false);launch()}}/>
              </div>
             
              {!changing&&error&&<div  >{error+''}</div>}
              {!changing&&data&&<div >
                Your subscription request has been sent. Thank you!
              </div>}
            </div>
          </div>
        </div>
      </div>
    </div>
    <div className="container footer-top">
      <div className="row gy-4">
        <div className="col-lg-4 col-md-6 footer-about">
          <a href="index.html" className="d-flex align-items-center">
            <span className="sitename">Digitalpixo</span>
          </a>
          <div className="footer-contact pt-3">            
            <p>
              <strong>Email:</strong> <span>robinworld.contact@gmail.com</span>
            </p>
          </div>
        </div>
        <div className="col-lg-2 col-md-3 footer-links">
          <h4>Useful Links</h4>
          <ul>
            <li>
              <i className="bi bi-chevron-right" /> <a href="/">Home</a>
            </li>          
            <li>
              <i className="bi bi-chevron-right" /> <a href="/#services">Services</a>
            </li>
            <li>
              <i className="bi bi-chevron-right" />{" "}
              <Link href="tos">Terms of service</Link>
            </li>
          </ul>
        </div>      
        <div className="col-lg-4 col-md-12">
          <h4>Follow Us</h4>         
          <div className="social-links d-flex">
            <a href="">
              <i className="bi bi-twitter-x" />
            </a>
            <a href="">
              <i className="bi bi-facebook" />
            </a>
            <a href="">
              <i className="bi bi-instagram" />
            </a>
            <a href="">
              <i className="bi bi-linkedin" />
            </a>
          </div>
        </div>
      </div>
    </div>
    <div className="container copyright text-center mt-4">
      <p>Environment: {process.env.NEXT_PUBLIC_APP_ENV}</p>
      <p>Version: {process.env.NEXT_PUBLIC_APP_VERSION}</p>
      <p>Build time: {get_build_time()}</p>
      <p>
        © <span>Copyright</span>{" "}
        <strong className="px-1 sitename">DigitaPixo</strong>{" "}
        <span>All Rights Reserved</span>
      </p>
 

    </div>
  </footer>
) }
