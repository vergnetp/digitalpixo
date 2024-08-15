'use client'
import { useState , useEffect} from 'react'
import * as server from '../../server'
import { useFunction } from '../../server'
import {FileUploader} from '../../lib/drag/FileUploader'
const Trial=()=>{
    const [api,setApi]=useState(null)
    const [loading,setLoading]=useState(false)
    const [error,setError]=useState(null)
    const [fileName,setFileName]=useState(null)
    const [image64,setImage64]=useState(null)
    const [translated_image64,setTranslated_image64]=useState(null)
    //const {data, error,loading, launch}=useFunction(async()=>server.translate(image64))
       
      const convertToBase64 = (file) => {        
        setFileName(file.name)
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = () => {          
            setImage64(reader.result);            
        };
        reader.onerror = (error) => {
            console.error("Error converting file to Base64:", error);
        };
    };

    const launch=async(api_key)=>{
      setLoading(true)
      let res=await server.translate(api_key,fileName,image64)
      const image_id = res.image_id
      const poll=async id=>{
        console.log('polling '+id)
        let ret=null
        try{
          ret=await server.get_translation(id)         
        }
        catch(e){console.log('err',e)}
        if(ret){
          setLoading(false)          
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
    <section className="section pb-0">  
<div className="container section-title pb-0 mb-0" data-aos="fade-up">
    <h2>Demo</h2>  
    </div>
    </section> 



    <div className="my-0 row g-3 small">
    <div className="col-sm-3"></div>
<div className="col-sm-6">

<FileUploader onDrop={ files=>{ convertToBase64(files[0])}}  />


  <div className="my-0 row g-3">
  <div className="mx-2 form-check">
    <input type="checkbox" className="form-check-input" id="exampleCheck1" />
    <label className="form-check-label" htmlFor="exampleCheck1">
      Delete Text Only
    </label>
  </div>
  </div>

  <div className="my-0 row g-3">
    <label className="col-sm-3 col-form-label" >Source Language:</label>
    <div className="col-sm-3">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  <label className="col-sm-3 col-form-label" >Target Language:</label>
    <div className="col-sm-3">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  </div>

  <div className="my-0 row g-3">
    <label className="col-sm-3 col-form-label" >Translation Model:</label>
    <div className="col-sm-3">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  <label className="col-sm-3 col-form-label" >Accuracy:</label>
    <div className="col-sm-3">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  </div>


  

  <div className="my-0 row g-3">
    <label className="col-sm-3 col-form-label" >Your Api Key:</label>
    <div className="col-sm-6">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control" placeholder="..."/>
  </div>
  <div className="col-sm-3 pe-1">
    <span  type="submit" onClick={e=>{if(!loading)launch(api)}} className="btn-getstarted mb-3">Launch
    {loading&&<span className="ms-2 spinner-border spinner-border-sm "  role="status" aria-hidden="true"></span>}
    </span>    
  </div>  
  </div>


   
        <div className="my-2 row g-3">
          <div className="col-sm-6 ">            
      <img className='me-0 img-responsive' src={image64} style={{'width': '100%', 'height': '100%'}}/>
      </div>
      <div className="col-sm-6 ">
      <img className='ms-0 img-responsive' style={{'width': '100%', 'height': '100%'}} src={translated_image64?'data:image/png;base64,'+translated_image64:null} />
      </div>
{/* {data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>} */}
{error&&<div className="alert alert-danger mt-2">{error}</div>}
</div>


</div>
<div className="col-sm-3"></div>
    </div>
   <p></p>
   
    </>
)}

export default Trial
