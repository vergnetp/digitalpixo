import helper from '../server'

export const upload=async(file)=>{
    let data = {uploaded_file:file, api_key:'hello'}
    console.log('todel', data)
    const res= helper('upload', data,'POST',false,true)
    return res
}
export const translate=async(api_key,image,image_name='unkown',  source_language=null, target_language=null,translation_model=null, accuracy=null,delete_only=null)=>{
    let data={api_key:api_key, image:image}
    if(image_name){data['image_name']=image_name}
    if (source_language){data['source_language']=source_language}
    if (target_language){data['target_language']=target_language}
    if (translation_model){data['translation_model']=translation_model}
    if (accuracy){data['accuracy_threshold']=accuracy}
    if (delete_only){data['delete_only']=delete_only}
    const res= helper('image/request_translation', data)
    return res
}
export const get_translation=async(image_id)=>{
    let data={ image_id:image_id}    
    const res= helper('image/get_translation', data, 'POST', false)
    return res
}