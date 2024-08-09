import {useState,useCallback,useEffect} from 'react'

let draggingCount = 0;
/**
 * 
 * @param {any} labelRef The container ref
 * @param {any} inputRef The input file ref
 * @param {Boolean} multiple true if multiple files can be dropped. false otherwise. Default to false.
 * @param {Faunction} handleChanges give a chance to validate the files (array of File ({name,size,type,lastModified})). files=>true
 * @param {Function} onDrop called on the drop (and if handleChanges returned true) of files (array of File ({name,size,type,lastModified}), files=>{}
 * @returns true if dragging is happening, false otherwise
 */
export const useDragging=(
    labelRef,
    inputRef, 
    multiple=false,
    handleChanges,
    onDrop
  )=> {    
    const [dragging, setDragging] = useState(false);
    const handleClick = useCallback(() => {
      inputRef.current.click();
    }, [inputRef]);
  
    const handleDragIn = useCallback((ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      draggingCount++;
      if (ev.dataTransfer.items && ev.dataTransfer.items.length !== 0) {
        setDragging(true);
      }
    }, []);
    const handleDragOut = useCallback((ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      draggingCount--;
      if (draggingCount > 0) return;
      setDragging(false);
    }, []);
    const handleDrag = useCallback((ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    }, []);
    const handleDrop = useCallback(
      (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        setDragging(false);
        draggingCount = 0;
  
        const allFiles = ev.dataTransfer.files;
        if (allFiles) {
            let files=null;
            if (allFiles instanceof File)files=[allFiles]
            if(allFiles instanceof FileList)files=Array.from(allFiles)
          const success = handleChanges(files);
          if (onDrop && success) onDrop(files);
        }
      },
      [handleChanges]
    );
    useEffect(() => {
      const ele = labelRef.current;
      ele.addEventListener('click', handleClick);
      ele.addEventListener('dragenter', handleDragIn);
      ele.addEventListener('dragleave', handleDragOut);
      ele.addEventListener('dragover', handleDrag);
      ele.addEventListener('drop', handleDrop);
      return () => {
        ele.removeEventListener('click', handleClick);
        ele.removeEventListener('dragenter', handleDragIn);
        ele.removeEventListener('dragleave', handleDragOut);
        ele.removeEventListener('dragover', handleDrag);
        ele.removeEventListener('drop', handleDrop);
      };
    }, [
      handleClick,
      handleDragIn,
      handleDragOut,
      handleDrag,
      handleDrop,
      labelRef
    ]);
  
    return dragging;
  }