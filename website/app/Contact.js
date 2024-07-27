"use client"

import {useState} from 'react'
import * as server from '../server'

const ContactMap=props=>(
    <div className="col-lg-5">
    <div className="info-wrap">
      <div
        className="info-item d-flex"
        data-aos="fade-up"
        data-aos-delay={200}
      >
        <i className="bi bi-geo-alt flex-shrink-0" />
        <div>
          <h3>Address</h3>
          <p>A108 Adam Street, New York, NY 535022</p>
        </div>
      </div>
      <div
        className="info-item d-flex"
        data-aos="fade-up"
        data-aos-delay={300}
      >
        <i className="bi bi-telephone flex-shrink-0" />
        <div>
          <h3>Call Us</h3>
          <p>+1 5589 55488 55</p>
        </div>
      </div>
      <div
        className="info-item d-flex"
        data-aos="fade-up"
        data-aos-delay={400}
      >
        <i className="bi bi-envelope flex-shrink-0" />
        <div>
          <h3>Email Us</h3>
          <p>info@example.com</p>
        </div>
      </div>
      <iframe
        src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d48389.78314118045!2d-74.006138!3d40.710059!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89c25a22a3bda30d%3A0xb89d1fe6bc499443!2sDowntown%20Conference%20Center!5e0!3m2!1sen!2sus!4v1676961268712!5m2!1sen!2sus"
        frameBorder={0}
        style={{ border: 0, width: "100%", height: 270 }}
        allowFullScreen=""
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </div>
  </div>
)

export const Contact=props=>{
  const [showLoading,setShowLoading]=useState(true)
  const [showError,setShowError]=useState(true)
  const [showSuccess,setShowSuccess]=useState(true)
  const [form,setForm]=useState({email:'',subject:'',message:'',name:''})  
  const [errorMsg,setErrorMsg]=useState(null)
  const [loading,setLoading]=useState(false)
  const [result,setResult]=useState(null) 
  const handleSubmit=async (e) =>{   
    console.log(form)    
      setErrorMsg(null);
      setShowError(true);setShowLoading(true);setShowSuccess(true);
      //if(!form.consent){setErrorMsg("You need to confirm you read the terms and privacy policy");return;}
      var _error=validate(form)
      if(form.message==='')_error="Please write a message"
      if (_error) {setErrorMsg(_error);return;}  
      setLoading(true)      
      const{data,error}=await server.sendMessage(form);
      setLoading(false) 
      if(error){setErrorMsg(error)}
      else{setResult(data)}
  }   
  const validate=(form)=> {
    var validRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
      if ((form.email.length > 0) && (!form.email.match(validRegex))) return 'Email address is not valid'
      if (form.email.length > 50) return 'Your email address is too long'
      if (form.subject.length > 100) return 'Your subject is too long'
      if (form.message.length > 10000) return 'your message is too long'
      return null
  }
  const handleBlur=(e)=> {
      setResult(null);setErrorMsg(null);setShowError(true);setShowLoading(true);setShowSuccess(true);
      setForm(form=>{/*if(e.target.name==='consent'){form.consent=!form.consent}else*/{form[e.target.name]= e.target.value};var err=validate(form);if(err)setErrorMsg(err);return form;})        
  }
      const load = <div className='alert alert-warning' show={showLoading} dismissible onClose={() => setShowLoading(false)}>Submitting...</div>;
      const err = <div className='alert alert-danger' show={showError} dismissible onClose={() => setShowError(false)}>{errorMsg}</div>;
      const res = <div className='alert alert-success' show={showSuccess} dismissible onClose={() => setShowSuccess(false)}>Message sent</div>;
  return(
    <section id="contact" className="contact section">
    <div className="container section-title" data-aos="fade-up">
      <h2>Contact</h2>
      <p>
        Please get in touch for any feedback or question
      </p>
    </div>
    <div className="container" data-aos="fade-up" data-aos-delay={100}>
      <div className="row gy-4">
      <div className="col-lg-2"></div>
        <div className="col-lg-8">
          <div           
            className="php-email-form"
            data-aos="fade-up"
            data-aos-delay={200}
          >
            <div className="row gy-4">
              <div className="col-md-6">
                <label htmlFor="name-field" className="pb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  name="name"
                  id="name-field"
                  className="form-control"
                  required=""
                />
              </div>
              <div className="col-md-6">
                <label htmlFor="email-field" className="pb-2">
                  Your Email
                </label>
                <input
                  type="email"
                  className="form-control"
                  onChange={handleBlur} onBlur={handleBlur} id="email" name="email"
                  required=""
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="subject-field" className="pb-2">
                  Subject
                </label>
                <input
                  type="text"
                  className="form-control"
                  onChange={handleBlur} onBlur={handleBlur} id="subject" name="subject"
                  required=""
                />
              </div>
              <div className="col-md-12">
                <label htmlFor="message-field" className="pb-2">
                  Message
                </label>
                <textarea
                  className="form-control"                  
                  rows={10}
                  id="message" onChange={handleBlur} onBlur={handleBlur} name="message"
                  required=""
                  defaultValue={""}
                />
              </div>
              <div className="col-md-12 text-center">

              {errorMsg ? err : <div />}
                            {result ? res : <div />}
                            {loading ? load : <div />}

                <div className="loading">Loading</div>
                <div className="error-message" />
                <div className="sent-message">
                  Your message has been sent. Thank you!
                </div>
                <button type="submit" onClick={handleSubmit}>Send Message</button>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-2"></div>
      </div>
    </div>
  </section>
)}