

export const SmartError=({error})=>{
   if(error){ return(
    <div className="alert alert-danger mt-2" 
    dangerouslySetInnerHTML={{ __html: error.replace(/^"(.*)"$/, '$1')}}></div>
    
)}
else{return (<></>)}
}

