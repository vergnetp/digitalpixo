export * from "./numbers";
export * from "./form";
export * from "./mounted";
export * from "./dates";
export * from "./files";
export * from "./navigation";
export * from "./text";
import { useEffect } from "react";

/**
 * Usage: const Client=()=>{const me=useRef(null);utils.useOnClickOutside(me,()=>alert(4))  return (div|ref={me}|div)}
 * See https://stackoverflow.com/questions/32553158/detect-click-outside-react-component?page=2&tab=scoredesc#tab-top (ruucm answer)
 * @param {any} ref the div your are targeting
 * @param {Function} handler the function to handle the click outside target - default to ()=>{}
 */
export function useOnClickOutside(ref, handler = () => {}) {
  useEffect(() => {
    const listener = (event) => {
      const targetEl = ref.current;
      if (targetEl && event.clientX) {
        const clickedX = event.clientX;
        const clickedY = event.clientY;
        const rect = targetEl.getBoundingClientRect();
        const targetElTop = rect.top;
        const targetElBottom = rect.top + rect.height;
        const targetElLeft = rect.left;
        const targetElRight = rect.left + rect.width;
        console.log("coordinates", rect, clickedX, clickedY);
        if (
          // check X Coordinate
          targetElLeft < clickedX &&
          clickedX < targetElRight &&
          // check Y Coordinate
          targetElTop < clickedY &&
          clickedY < targetElBottom
        ) {
          return;
        }
        // trigger event when the clickedX,Y is outside of the targetEl
        handler(event);
      }
    };

    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);

    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref, handler]);
}

/**
 * Deep clones the provided data.
 * This function creates a new object with the same data as the original,
 * handling both primitive values and complex objects.
 *
 * If the data is a string, it returns a new `String` object. For other types,
 * it uses `structuredClone` to ensure a deep copy of the data. Note that `structuredClone`
 * supports most built-in types but does not handle certain types like functions, `undefined`,
 * or circular references.
 *
 * @param {*} data - The data to be cloned. This can be any type, including objects, arrays, or primitives.
 * @returns {*} A new instance of the data with the same value as the original. For strings, it returns a new `String` object.
 */
export function clone(data) {
  if (typeof data === "string") {
    // Strings are immutable, so returning a new String object.
    return new String(data);
  }

  // Use structuredClone for deep cloning of complex objects.
  return structuredClone(data);

  // Alternatively, you could use JSON methods for simple cases, but this has limitations.
  // return JSON.parse(JSON.stringify(data));
}
