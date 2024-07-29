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

const helper=async (data, api)=>{
    
        let domain = get_server_domain()        
        let res=null
        try{
        if (data){
     res = await fetch(domain + api, {
        method: "POST",
        body: JSON.stringify(data),       
            headers: {'Content-Type': 'application/json'},         
      });      
    }
    else{
         res = await fetch(domain + api) 
    }
    if (res.status!='ok'){
        throw res.statusText
    }
    console.log('bef',res)
      const js=await res.json()
      return {data:js,error:null}
    }
    catch(error) {        
        console.log('ca',error)
        return {data:null, error:error}
    }
}

export const sendMessage=async (data)=>{
    return helper(data,'email/send')    
}

export const createSession=async(quantity, product_name)=>{
    let data = {quantity:quantity, product_name:product_name}
    return helper(data,'payment/create_checkout')
}

export const getSession=async(order_id)=>{
    const res= helper(null,'payment/retrieve_order?order_id='+order_id)
    return res
}