'use client'
import { useState } from 'react'
import * as server from '../../server'
import { useFunction } from '../../server'
const Trial=()=>{
    const [api,setApi]=useState(null)
    const {data, error,loading, launch}=useFunction(server.useApi)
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
    <div className="col-sm-8">
    <input type="text" onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  <div className="col-sm-2">
    <button type="submit" onClick={e=>launch(api)} className="btn btn-primary mb-3">Try</button>
  </div>
  </div>
  </div>
  <div className="col-sm-3"></div>
    </div >

{data&&<span className="alert alert-success">Remaining uses: {data.remaining_uses}</span>}
{loading&&<span className="alert alert-warning">Loading..</span>}
{error&&<span className="alert alert-danger">{error}</span>}

    </div>
    </section>
    </>
)}

export default Trial
