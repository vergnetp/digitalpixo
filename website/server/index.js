const dev_domain="http://localhost:1000/"
const prod_domain="https://api.digitalpixo.com/"
const domain =dev_domain

const helper=async (data, api)=>{
    try{
        console.log(data)
    const res = await fetch(domain + api, {
        method: "POST",
        body: JSON.stringify(data),       
            headers: {'Content-Type': 'application/json'},         
      });      
      const js=await res.json()
      return {data:js,error:null}
    }
    catch(error) {
        console.log(error)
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
    const res= await fetch(domain + 'payment/finalize_order?order_id='+order_id)
    const js=await res.json()
    return {data:js,error:null}
}