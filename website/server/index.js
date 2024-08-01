export * from './useFunction'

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

const helper=async (api, data=null)=>{    
        let domain = get_server_domain()        
        let res=null
        try{
        if (data){
     res = await fetch(domain + api, {
        method: "POST",
        body: data && JSON.stringify(data),       
            headers: {'Content-Type': 'application/json'},         
      });      
    }
    else{
         res = await fetch(domain + api) 
    }
}
catch(e){  
    throw e
}
    if (!res.ok){        
        let js=null
        try{
            js=await res.json()                      
        }
        catch(e){}
        if(js)throw js.detail
        throw 'Error. ' + res.statusText
    }   
      const js=await res.json()
      return js 

}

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
    const res= helper('payment/finalize_order?order_id='+order_id)
    return res
}

export const create_trial=async(product_name, email)=>{
    let data = {quantity:1,product_name:product_name, customer_email:email}
    const res= helper('payment/create_trial', data)
    return res
}