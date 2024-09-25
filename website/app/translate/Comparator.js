
'use client'
import { PDFViewer } from "../../lib/PdfViewer";
import { useEffect, useState } from 'react';


export const Comparator = ({width=200,height=200*1.41 }) => {
    const [dim, setDim] = useState({ width: width, height: height });

    const updateDimensions = () => {
        console.log('updateDimesnsions',width,height)
        let w=width
        let h=height
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        const smallScreen = screenWidth < 768;
        if(smallScreen){
            while(w<(screenWidth - 80)) {//&& h*2<screenHeight*0.9){
                w=w*1.1
                h=h*1.1
            }
            h=h*2
        }
        else{
            console.log('before',w,h)
            while(w*2<(screenWidth *0.7) && h<(screenHeight*0.8)){
                w=w*1.1
                h=h*1.1
            }
            console.log('after',w,h)
            
            w=w*2
        }
        const newDim = { width: `${w}px`, height: `${h}px` };
        setDim(newDim);
        console.log(`screen width: ${screenWidth}, new dim: ${JSON.stringify(newDim)}`)
    };

    useEffect(() => {
       

        // Set dimensions on load
        if (dim.width===width){
            console.log('uodate');
            updateDimensions();}

        // Listen for window resize events
        window.addEventListener('resize', updateDimensions);

        // Cleanup listener on component unmount
        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    return (
        <div className="row m-1" style={dim}>
           
    
    <div className="col-12 col-md-6 p-1 border">
    
    <PDFViewer
                url={             
                  "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf" ||
                  content
                }
                currentPage={1}
                style={{ width: "100%", height: "100%" }}
               
              />
    
    </div>
    <div className="col-12 col-md-6 p-1 border">
    <PDFViewer
                url={             
                  "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf" ||
                  content
                }
                currentPage={1}
                style={{ width: "100%", height: "100%" }}
               
              />
    
    
    </div>
    </div>
    
            )
};



export const OldComparator = ({w,h }) => {
    const [dim, setDim] = useState({ width: '100%', height: 'auto' });

    useEffect(() => {
        const updateDimensions = () => {
            const screenWidth = window.innerWidth;
            const smallScreen = screenWidth < 768;
            const newDim = smallScreen
                ? { width: `${screenWidth - 16*3*2}px`, height: `${(screenWidth - 6*3*2)* 1.41}px` }
                : { width: `${0.66 * screenWidth}px`, height: `${0.33 * screenWidth * 1.41}px` };
            setDim(newDim);
            console.log(`screen width: ${screenWidth}, new dim: ${JSON.stringify(newDim)}`)
        };

        // Set dimensions on load
        updateDimensions();

        // Listen for window resize events
        window.addEventListener('resize', updateDimensions);

        // Cleanup listener on component unmount
        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    return (
        <div className="row m-1" style={dim}>
           
    
    <div className="col-12 col-md-6 p-1 border">
    
    <PDFViewer
                url={             
                  "https://raw.githubusercontent.com/mozilla/pdf.js/ba2edeae/web/compressed.tracemonkey-pldi-09.pdf" ||
                  content
                }
                currentPage={1}
                style={{ width: "100%", height: "100%" }}
               
              />
    
    </div>
    <div className="col-12 col-md-6 p-1 border">
    
    </div>
    </div>
    
            )
};

