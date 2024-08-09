import helper from '../server'

export const translate=async(image64, source_language='en', target_language='en', accuracy_threshold=0.72)=>{
    const res= helper('image/translate?image64='+image64+'&source_language='+source_language+'?target_language='+target_language+'?accuracy_threshold='+accuracy_threshold)
    return res
}

export const get_translation=async(image_id)=>{
    const res= helper('image/get_translation?image_id='+image_id)
    return res
}