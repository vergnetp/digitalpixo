import { useCallback, useRef, useEffect } from "react";

/**
 * Custom React hook that tracks the mounted state of a component.
 *
 * This hook is useful for preventing state updates on unmounted components, which can lead to memory leaks or runtime errors.
 * It returns a function that can be called to check if the component is still mounted.
 *
 * Useage: const isMounted = useMountedState(); if(isMounted()){//do stuff}
 *
 * @returns {function(): boolean} - A function that returns `true` if the component is mounted, `false` if it is not.
 */
export function useMountedState() {
  const mountedRef = useRef(false);
  const get = useCallback(() => mountedRef.current, []);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  return get;
}
