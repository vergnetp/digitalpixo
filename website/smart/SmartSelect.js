import { useState, useEffect,useRef } from "react";
import * as utils from "../utils";

/**
 * @todo Add a search box
 * @param {any} options list of {value,label,selected} objects e.g. [{value:'en-GB',label:'English',selected:false}]
 * @param {Function} handleClose a callback when user close the drowpdown e.g selections=>setSelections(selections)
 * @param {Boolean} all true if all must be selected by defaut - default to false
 * @param {Boolean} multi true if user can select multiple options - default to false
 * @param {string} className optional class
 **/
export const SmartSelect = ({
  options = [],
  handleClose = (selections) => {},
  all=false,
  multi=false,
  className='',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [cachedOptions, setCachedOptions] = useState(multi?[
    {
      value: "all",
      label: "Select All",
      selected: !options.find((o) => !o.selected),
    },
    ...utils.clone(options),
  ]:[...utils.clone(options)]);

  const submit = (options=null) => {  
    if (isOpen ) {     
      handleClose(
        (options||cachedOptions) 
          .filter((op) => op.selected && op.value !== "all")
          .map((op) => op.value)
      );     
    }    
  };

  const handleOptionChange = (isChecked, value) => {
    const newCachedOptions = multi?utils.clone(cachedOptions):cachedOptions.map(op=>({...op,selected:false}));
    if (value === "all") {
      newCachedOptions.forEach((op) => {
        op.selected = isChecked;
      });
    } else {    
      const option = newCachedOptions.find((op) => op.value === value);
      option.selected = isChecked;
      if (!isChecked) newCachedOptions[0].selected = false;
    }
    setCachedOptions(newCachedOptions);
    if(!multi)submit(newCachedOptions)
  };
const me=useRef(null)
utils.useOnClickOutside(me,()=>{setIsOpen(false);submit()})
  return (
    <div 
      onKeyUp={(e) => {
        if (e.key === "Enter") toggleDropdown();
      }}
      className={`dropdown ${isOpen ? "show " : " "}`}
    >
      <small>
      <div
        onClick={e=>setIsOpen(op=>!op)}      
        className={"input-group border rounded-top rounded-bottom " }     
      >
        <input      
          type="text"
          className={"form-control  "+className}
          value={cachedOptions
            .filter((op) => op.selected && op.value !== "all")
            .map((op) => op.label || op.value)
            .join(",")}
        ></input>
        <button
       
          type="button"
          className="btn  btn-sm dropdown-toggle dropdown-toggle-split"
        />
      </div>
      <div ref={me}
       // style={{ owidth: "10%" }}
        className={`dropdown-menu ${isOpen ? "show" : ""}`}
        aria-labelledby="multiSelectDropdown"
      >
       
        {cachedOptions.map((option) => (
          <div className={"form-check mx-1 "+(option.selected&&!multi?'bg-primary':'')} onClick={e=>handleOptionChange(!option.selected, option.value)} >
           {multi? <input
              type="checkbox"
              key={option.value}
              checked={option.selected}             
              className="form-check-input"
            />:<span/>}
            <span className={"form-check-label "}>
              {option.label || option.value}
            </span>
          </div>
        ))}
      </div>
      </small>

    </div>
  );
};