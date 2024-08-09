import helper from '../server'

export const translate=async(image64, source_language='en', target_language='en', accuracy_threshold=0.72)=>{
    let data={
        image64:image64,
        source_language:source_language,
        target_language:target_language,
        accuracy_threshold:accuracy_threshold
    }
    const res= helper('image/translate', data)
    return res
}
export const get_translation=async(image_id)=>{
    let data={image_id:image_id}
    const res= helper('image/get_translation', data, 'POST', false)
    return res
}