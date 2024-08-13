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
       
      const convertToBase64 = (file) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = () => {
          console.log(reader.result)
            setImage64(reader.result);
        };
        reader.onerror = (error) => {
            console.error("Error converting file to Base64:", error);
        };
    };

    const launch=async(api_key)=>{
      setLoading(true)
      let res=await server.translate(image64)
      const image_id = res.image_id
      const poll=async id=>{
        console.log('polling '+id)
        let ret=null
        try{
          ret=await server.get_translation(id)
          console.log(ret)
        }
        catch(e){console.log('err',e)}
        if(ret){
          setLoading(false)
          console.log('Yahoo')
          console.log(ret)
          setTranslated_image64(ret)
        }
        else{
          setTimeout(poll, 10000, id)
        }
      }
      poll(image_id)
    } 
    useEffect(()=>{setTranslated_image64(null)},[image64])   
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
    
    <FileUploader onDrop={ files=>{ convertToBase64(files[0])}}  />
        <div className="row">
          <div className="col-sm-6 ">
      <img className='me-3' src={image64} width={300}/>
      </div>
      <div className="col-sm-6 ">
      <img className='ms-3' src={translated_image64?'data:image/jpeg;base64,'+translated_image64:null} width={300}/>
      </div>
{/* {data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>} */}
{error&&<div className="alert alert-danger mt-2">{error}</div>}
</div>


</div>
    </div>
    </div>
    </section>
    </>
)}

export default Trial
