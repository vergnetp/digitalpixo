'use client'
import React, { useEffect, useState } from 'react';

export const SmartImage = ({ src, ...props }) => {
  const [finalSource,setFinalSource]=useState(src)
  const srcWebp = src.split('.')[0] + '.webp';
  useEffect(() => {          
      const webpImg = new Image();
      webpImg.onload = () => setFinalSource(srcWebp);
      webpImg.onerror = () => setFinalSource(src)
      webpImg.src = srcWebp;    
  }, [src]);
 
  
  return <img src={finalSource} {...props} />
};
