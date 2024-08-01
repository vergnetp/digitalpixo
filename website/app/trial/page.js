'use client'
import { useState , useEffect} from 'react'
import * as server from '../../server'
import { useFunction } from '../../server'
const Trial=()=>{
    const [api,setApi]=useState(null)
    const {data, error,loading, launch}=useFunction(server.useApi)
    useEffect(()=>{
      const queryParameters = new URLSearchParams(window.location.search)
      const key = queryParameters.get("key")
      setApi(key)      
    },[])
    return(
    <>
       <section />
    <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
    <h2>Demo</h2>   
    <div className="my-3 row g-3">
    <div className="col-sm-3"></div>
<div className="col-sm-6">
<div className="row">
    <label className="col-sm-2 col-form-label" >Your key:</label>
    <div className="col-sm-7">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  <div className="col-sm-3 pe-2">
    <span  type="submit" onClick={e=>{if(!loading)launch(api)}} className="btn-getstarted mb-3">Try
    {loading&&<span className="ms-2 spinner-border spinner-border-sm "  role="status" aria-hidden="true"></span>}
    </span>

  </div>
  <div className="col-sm-3"></div>
  </div>
    
{data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>}
{error&&<div className="alert alert-danger mt-2">{error}</div>}


</div>
    </div>
    </div>
    </section>
    </>
)}

export default Trial
