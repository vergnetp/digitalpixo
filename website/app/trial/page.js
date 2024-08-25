'use client'
import { useState , useEffect} from 'react'
import * as server from '../../server'
import { useFunction } from '../../server'
import {FileUploader} from '../../lib/drag/FileUploader'
import { SmartError} from '../../smart'
import * as utils from '../../utils'
import js from '../../../config/languages.json'

const Trial=()=>{
    const [api,setApi]=useState(null)
    const [loading,setLoading]=useState(false)
    const [error,setError]=useState(null)
    const [fileName,setFileName]=useState(null)
    const [image64,setImage64]=useState(null)
    const [file,setFile]=useState(null)
    const [translated_image64,setTranslated_image64]=useState(null)
    const [sourceLanguage,setSourceLanguage]=useState('English')
    const [targetLanguage, setTargetLanguage]=useState('English')
    const [translationModel,setTranslationModel]=useState('google')
    const [accuracy,setAccuracy]=useState(0.72)
    const [deleteOnly,setDeleteOnly]=useState(false)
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

    const launch=async()=>{
      try{
      setLoading(true)
      setError(null)
      //let ret=await server.upload(file)
      //console.log(ret)
      let res=await server.translate(api,image64,fileName,sourceLanguage,targetLanguage,translationModel,accuracy,deleteOnly)
      const image_id = res.image_id
      const poll=async id=>{
        console.log('polling '+id)
        let ret=null
        try{
          ret=await server.get_translation(id)
          console.log(ret)         
        }
        catch(e){console.log('err',e)}
        if(ret.status=='done'){
          setLoading(false)          
          setTranslated_image64(ret.result)
        }
        else{
          setTimeout(poll, 1000, id)
        }
      }
      poll(image_id)
    }
    catch(e){
      setLoading(false)
      setError(JSON.stringify(e))
    }
    } 
    useEffect(()=>{setTranslated_image64(null)},[image64])   
    useEffect(()=>{
      const queryParameters = new URLSearchParams(window.location.search)
      const key = queryParameters.get("key")
      setApi(key)      
    },[])
    return(
    <>
       <section className="pb-0"/>
    <section className="section pb-0 ">  
<div className="container section-title pb-0 mb-0" data-aos="fade-up">
    <h2>Demo</h2>  
    </div>
    </section> 



    <div className="mt-0 mb-3 row g-3 p-3 small">
    <div className="col-sm-3"></div>
<div className="col-sm-6">

<FileUploader onDrop={ files=>{ setFile(files[0]);convertToBase64(files[0])}}  />


  <div className="my-0 row g-3">
  <div className="mx-2 form-check">
    <input type="checkbox" className="form-check-input" checked={deleteOnly} onChange={e=>{setDeleteOnly(!deleteOnly)}} />
    <label className="form-check-label" htmlFor="exampleCheck1">
      Delete Text Only
    </label>
  </div>
  </div>

  <div className="my-0 row g-3">
  <label className="col-sm-3 col-form-label" >Translation Model:</label>
    <div className="col-sm-3">
    <select className="form-select form-select-sm" onChange={e=>setTranslationModel(e.target.value)} >
  <option selected={translationModel=='google'} value='google'>Google</option>
  <option selected={translationModel=='deepl'} value='deepl'>DeepL</option>
</select>   </div>
  <label className="col-sm-3 col-form-label" >Target Language:</label>
    <div className="col-sm-3">
    <select className="form-select form-select-sm" onChange={e=>setTargetLanguage(e.target.value)} >
    {js.data.map(l=> {if((translationModel=='google' &&l.google)||(translationModel=='deepl' &&l.deepl)){return <option selected={targetLanguage==l.language} value={l.language}>{l.language}</option>}})} 
</select>  </div>
  </div>
{false&&(
  <div className="my-0 row g-3">
  <label className="col-sm-3 col-form-label" >Source Language:</label>
    <div className="col-sm-3">
    <select className="form-select form-select-sm" onChange={e=>setSourceLanguage(e.target.value)} >
      {js.data.map(l=> <option selected={sourceLanguage==l.language} value={l.language}>{l.language}</option>)} 
</select>
     </div>
 
  <label className="col-sm-3 col-form-label" >Accuracy ({utils.formatAmount(accuracy*100,0)}%):</label>
    <div className="col-sm-3">
    <input type="range" className="form-range" min="0" max="1" step="0.01" defaultValue={accuracy} onChange={e=>setAccuracy(e.target.value)} />
  </div>
  </div>
)}

  

  <div className="my-0 row g-3">
    <label className="col-sm-3 col-form-label" >Your Api Key:</label>
    <div className="col-sm-6">
    <input type="text" defaultValue={api} onBlur={e=>setApi(e.target.value)} className="form-control form-control-sm" placeholder="..."/>
  </div>
  <div className="col-sm-3 pe-1">
    <span  type="submit" onClick={e=>{if(!loading)launch()}} className="btn-getstarted mb-3">Launch
    {loading&&<span className="ms-1 spinner-border spinner-border-sm "  role="status" aria-hidden="true"></span>}
    </span>    
  </div>  
   
  </div>
  <SmartError error={error}/>
  
        <div className="my-2 row g-3">
          <div className="col-sm-6 ">            
      <img className='me-0 img-responsive' src={image64} style={{'width': '100%', 'height': '100%'}}/>
      </div>
      <div className="col-sm-6 ">
      <img className='ms-0 img-responsive' style={{'width': '100%', 'height': '100%'}} src={translated_image64?translated_image64:null} />
      </div>
{/* {data&&<div className="alert alert-success mt-3">Remaining uses: {data.remaining_uses}</div>} */}

</div>


</div>
<div className="col-sm-3"></div>
    </div>
   
   
    </>
)}

export default Trial
