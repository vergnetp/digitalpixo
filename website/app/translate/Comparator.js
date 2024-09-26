"use client";
import { useEffect, useState } from "react";

/**
 * Comparator component adjusts the dimensions of child components
 * based on the screen size and the number of components. It ensures
 * that each component fits within the available screen space.
 *
 * @param {Object} props - Component props.
 * @param {int} width - largest width of all children
 * @param {int} height - largest height of all children
 * @param {React.ReactNode[]} props.children - Components to be displayed.
 * @returns JSX.Element - A responsive layout that resizes its components.
 */
export const Comparator = ({ width, height, children }) => {
  if (!children || !Array.isArray(children) || width === 0 || height === 0)
    return null;

  const [dim, setDim] = useState({
    width: Math.max(200, width * 0.5),
    height: Math.max(200, height * 0.5),
  });

  /**
   * Dynamically update dimensions of the layout based on screen size and the number of components.
   */
  const updateDimensions = () => {
    // console.log("Updating dimensions...", height / width);

    let w = width / width;
    let h = height / width;

    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    const smallScreen = screenWidth < 768;

    if (smallScreen) {
      // Increase size to fit within the screen on small devices
      while (w < screenWidth - 80) {
        w *= 1.1;
        h *= 1.1;
      }
      // Stack components vertically on small screens
      h *= children.length;
    } else {
      // Scale components to fill the available space on larger screens
      while (
        w * children.length < screenWidth * 0.7 &&
        h < screenHeight * 0.8
      ) {
        w *= 1.1;
        h *= 1.1;
      }
      w *= children.length;
    }

    // Handle cases where there are more than 12 components
    if (children.length > 12) {
      w = Math.min(w, screenWidth * 0.9); // Restrict max width
      h = Math.min(h, screenHeight * 0.9); // Restrict max height
    }
    /* console.log(
      "final total dimensions for each:",
      w / children.length,
      h,
      h / (w / children.length)
    ); */
    setDim({ width: `${w}px`, height: `${h}px` });
  };

  useEffect(() => {
    //if (dim.width === Math.max(200, width * 0.5))
    updateDimensions(); // Initial dimension update on mount
    window.addEventListener("resize", updateDimensions); // Update dimensions on window resize

    return () => {
      window.removeEventListener("resize", updateDimensions); // Cleanup on unmount
    };
  }, [width, height, children]); // Re-run effect when children change

  return (
    <div className="row m-2" style={dim}>
      {children.map((child, i) => (
        <div
          key={i}
          className={`col-12 col-md-${
            Math.min(12 / children.length, 12) || 12
          }  p-1 `}
        >
          {child}
        </div>
      ))}
    </div>
  );
};

export const ImageViewer = ({ src, alt, className, style, onDimensions }) => {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const img = new Image();
    img.src = src;

    img.onload = () => {
      const newDim = { width: img.naturalWidth, height: img.naturalHeight };
      setDimensions(newDim);
      console.log("onDimensions", newDim);
      onDimensions(newDim);
    };

    img.onerror = () => {
      console.error("Failed to load image");
    };
  }, [src]);

  return (
    <img
      src={src}
      alt={alt || "image preview"}
      style={{ ...style }}
      className={`img-fluid w-100 h-100 ${className}`}
    />
  );
};
