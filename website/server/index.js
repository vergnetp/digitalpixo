//import io from 'socket.io-client';
export * from './useFunction'
export * from './image'

const dev_domain="http://localhost:1000/"
const uat_domain="https://uat.api.digitalpixo.com/"
const prod_domain="https://api.digitalpixo.com/"



const get_env=()=>{
    if (process.env.NEXT_PUBLIC_APP_ENV){
        return process.env.NEXT_PUBLIC_APP_ENV
    }
    else{
        return 'dev'
    }
}

const get_server_domain=()=>{
    let env = get_env()
    switch (env) {
        case 'prod':
            return prod_domain           
        case 'uat':
            return uat_domain
        default:
            return dev_domain
    }
}

var exampleSocket; 
  
function connect(){ 
    const ws_url=get_server_domain().replace('http','ws')+'image/ws'
    console.log(ws_url)
    exampleSocket = new WebSocket(ws_url); 
    exampleSocket.onopen = function (event) { console.log("/!\\ Connexion serveur"); } 
    exampleSocket.onerror = function (event) { console.log(event); } 
    exampleSocket.onmessage = function (event) { console.log(event.data); } 
    exampleSocket.onclose = function (event) { console.log("/!\\ Déconnexion serveur"); } 
}
//connect()

const buildURI = (baseUrl, params) => {
    const queryString = Object.keys(params)
      .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
      .join('&');
    return `${baseUrl}?${queryString}`;
  };

const helper=async (api, data=null, method='POST', useJson=true,useForm=false)=>{ 
    console.log('hi') 
    
        let domain = get_server_domain()
        console.log(domain)        
        let res=null
        try{
        if (useJson){
     res = await fetch(domain + api, {
        method: method,
        body: data && JSON.stringify(data),       
            headers: {'Content-Type': 'application/json'},         
      });      
    }    
    else{
        if(useForm){
            console.log('useForm')
            res = await fetch(domain + api, {
                method: method,
                form: data/*todo*/,       
                    headers: {'Content-Type': ' multipart/form-data;boundary="boundary"'},         
              });
            console.log('useForm end', res)
        }
        else{
        let uri=null
        try{
         uri=buildURI(domain+api, data)
         console.log(uri)
        }
        catch(e){
            console.log('uri error', e)
        }
        res = await fetch(uri,{method:method}) 
    }
    }
}
catch(e){  
    throw 'Network Error'
}

    if (!res.ok){   
        console.log('fetch result is not ok',res.status)
        
        
        let js=null
        try{
            js=await res.json()  
            console.log(js)                    
        }
        catch(e){}

        if(js){
            if (res.status ==422){
                console.log(js.detail.length)
                var err='<ul style=margin-bottom:0px>'
            for (const detail of js.detail){
                             
                err+='<li>'+detail.loc[1]+' '+detail.msg+'</li>'
            }
            err+='</ul>'
            console.log(err)
            throw err
            } 
            else{   
            throw js.detail+''||'Internal Error'
            }
        }
        throw res.statusText||'Internal Error'
    
    }   
    let js=null
    try{
      js=await res.json()
    }
    catch(e){
        try{
        txt = await res.text()
        return txt
        }
        catch(e){
            throw 'Error: Cannot process server results.'
        }
    }      
      if (typeof js === 'object' && 'status_code' in js){
      if (js.status_code!=200){
        throw 'Error: '+js?.detail||'Internal Error'
      }
    }      
      return js 
       

}
export default helper
export const useApi=async(api_key, data=null)=>{    
    return helper('payment/dummy_use', {api_key:api_key}) 
}

export const sendMessage=async (data)=>{
    return helper('email/send', data)    
}

export const createSession=async(quantity, product_name)=>{
    let data = {quantity:quantity, product_name:product_name}
    return helper('payment/create_checkout', data)
}

export const getSession=async(order_id)=>{
    let data={order_id:order_id}
    const res= helper('payment/finalize_order', data,'GET')
    return res
}

export const create_trial=async(product_name, email)=>{
    let data = {quantity:1,product_name:product_name, customer_email:email}
    const res= helper('payment/create_trial', data)
    return res
}

export const subscribe=async(email)=>{
    console.log('email',email)    
    let data={email:email}
    const res= helper('users/subscribe', data)
    return res
}
