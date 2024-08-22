'use client'
import Link from 'next/link'
import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import js from 'react-syntax-highlighter/dist/esm/languages/hljs/javascript';
import docco from 'react-syntax-highlighter/dist/esm/styles/hljs/docco';

SyntaxHighlighter.registerLanguage('javascript', js);

const Parameter=({name, type, isRequired=false, children})=>(
    <li className="list-group-item"><div><span><strong>{name}</strong></span><span className='ms-3 text-muted'>{type}</span>{isRequired&&<span className='ms-3 text-secondary'><strong>Required</strong></span>}</div>{children}</li>
)

const ApiParams=({end_point,method='POST',descriptions})=>(
    <div className="card">    
  <ul className="list-group list-group-flush">
    <li className="list-group-item"><h5 className="mt-1 "><span>{method}</span><span className="ms-3">{end_point}</span></h5></li>
    {
        descriptions.map(des=>(<Parameter name={des.name} type={des.type} isRequired={des.isRequired}>{des.description}</Parameter>))
    }
    </ul>
  </div>
    
)

const ApiDoc=({end_point,method='POST',responses=[],descriptions})=>{    
    let body=descriptions.map(des=>{let quote=typeof des.example === 'string'?'"':'';return `            "${des.name}": ${quote}${des.example===false?des.example:(des.example||des.type)}${quote}`})
    body=body.join(',\n')
    var code=`fetch("https://api.digitalpixo.com/${end_point}", {
        headers: {
            "Content-Type": "application/json"
        },
        method: "${method}",
        body: JSON.stringify({
${body}
        })
    })`
   
    return(
    <div className="row g-3">
    <div className="my-3 col-sm-6">
    <ApiParams end_point={end_point} descriptions={descriptions}/>  
      </div>
      <div className="my-3 col-sm-1"></div>
      <div className="my-3 col-sm-5">
      <SyntaxHighlighter language="javascript" style={docco} wrapLongLines={true}>
      {code}
    </SyntaxHighlighter>
    {responses.map(response=>
    <SyntaxHighlighter language="javascript" style={docco} wrapLongLines={true}>        
{
`Response:
${JSON.stringify(response)}`
}     
    </SyntaxHighlighter>
    )}
      </div>
    </div> 
)
}

const Instructions=()=>(
    <>
       <section />
    <section className="section">  
<div className="container section-title pb-0" data-aos="fade-up">
    <h2>Instructions</h2>  
    </div><div className="container small p-3">


        <h5>Step 1: upload a document to the /document endpoint</h5> 
    <div className="my-3">
    This call uploads a document and queues it for translation. The call returns once the upload is complete, returning a document ID and key which can be used to query the translation status and to download the translated document once translation is complete.
</div>
<div className="my-3">
Because the request includes a file upload, it must be an HTTP POST request with content type multipart/form-data.
</div>
<div className="my-3">
Please be aware that the uploaded document is automatically removed from the server once the translated document has been downloaded. You have to upload the document again in order to restart the translation.
    </div >


  
<ApiDoc end_point='image/translate' responses={[{image_id:'saa44-dfs5'}]} descriptions={[
    {name:'api_key',type:'string',isRequired:true,description:'Your api key',example:'hi4h2u-jk4nji'},
    {name:'image',type:'string',isRequired:true,description:`The base 64 string representation of the image`,example:'data:image/jpeg;base64,iVBORw0KGgoA...SUVORK5CYII='},
    {name:'target_language',type:'string',isRequired:false,description:`The language to translate to. Defaults to "English"`,example:'German'},
    {name:'translation_model',type:'string',isRequired:false,description:`Which translation platform to use. Either "google" or "deepl". Defaults to "google".`,example:'deepl'},
    {name:'delete_only',type:'bool',isRequired:false,description:`Wether to delete the text only or also translate it. Defaults to false.`,example:true},
    ]}/>  
  






    <h5 className="my-3"> Step 2: Check the status and process the result</h5> 
    <div className="my-3">
Please note that the seconds_remaining parameter is just an estimate and can be unreliable. We recommend polling the document status, either in regular intervals or with exponential back-off. Translation time depends on the document size and server load, but should be in the order of seconds for small documents and 1-2 minutes for larger documents once translation has started.
</div>
    <div className="my-3">
Once the status of the document translation process is done, the result can be downloaded.
</div>
<div className="my-3">
For privacy reasons the translated document is automatically removed from the server once it was downloaded and cannot be downloaded again.
</div>


<ApiDoc end_point='image/get_translation' responses={[{status:'in progress'},{status:'done',result:'data:image/jpeg;base64,iV...SUVORK5CYII=',age:2547899},{status:'in progress'}]} descriptions={[
    {name:'image_id',type:'string',isRequired:true,description:'The image id returned from Step 1',example:'saa44-dfs5'},
    {name:'return_file',type:'bool',isRequired:false,description:`Wether to return the file or the content (string 64 representation of an image). Default to false.`,example:false}
    ]}/>  
  

</div>
    
    </section>
    </>
)

export default Instructions
