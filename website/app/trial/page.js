'use client'
import { useState , useEffect} from 'react'
import * as server from '../../server'
import { useFunction } from '../../server'
import {FileUploader} from '../../lib/drag/FileUploader'
const Trial=()=>{
    const [api,setApi]=useState(null)
    const [loading,setLoading]=useState(false)
    const [error,setError]=useState(null)
    const [image64,setImage64]=useState(null)
    const [translated_image64,setTranslated_image64]=useState(null)
    //const {data, error,loading, launch}=useFunction(async()=>server.translate(image64))
    const fileToBase64 = async (file) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => resolve(reader.result)
        reader.onerror = (e) => reject(e)
      })    
    
    const launch=async(api_key)=>{
      let res=await server.translate(image64.replace('data:image/jpeg;base64,',''))
      const image_id = res.image_id
      const poll=async id=>{
        console.log('polling '+id)
        let ret=await server.get_translation(id)
        if(ret){
          setTranslated_image64(ret)
        }
        else{
          setTimeout(poll, 5000, id)
        }
      }
      poll(image_id)
    }    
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
    <p>string: {image64}</p>
  </div>
  <div className="col-sm-3"></div>
  </div>
    
    <FileUploader onDrop={async files=>{const ret=await fileToBase64(files[0]);setImage64(ret)}}  />
      <img src={image64} width={300}/>
      <img src={translated_image64} width={300}/>
{/* {data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>} */}
{error&&<div className="alert alert-danger mt-2">{error}</div>}


</div>
    </div>
    </div>
    </section>
    </>
)}

export default Trial
