import { useCallback, useRef, useState, useEffect } from "react";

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

/**
 * Wrap an async function (e.g. call to server) so that it return data/error, but also a loading flag until resolution
 * Can be refreshed as needed by calling launch(arg1, arg2...)
 * By calling reset(), the state is reset to { data: null, error: null, loading: false }
 * @param {*} fn The async function that needs to be wrapped
 * @param {*} deps list of dependencies. Defaults to []
 * @returns {*} {data, error, loading, launch, reset}
 */
export function useFunction(fn, deps = []) {
  const lastCallId = useRef(0);
  const isMounted = useMountedState();
  const [state, set] = useState({ data: null, error: null, loading: false });

  const reset = useCallback(
    () => isMounted() && set({ data: null, error: null, loading: false })
  );

  const launch = useCallback((...args) => {
    const callId = ++lastCallId.current;

    if (!state.loading) {
      set((prevState) => ({ ...prevState, loading: true }));
    }

    return fn(...args).then(
      (value) => {
        console.log("todel", value);
        isMounted() &&
          callId === lastCallId.current &&
          set({ data: value, error: null, loading: false });

        return value;
      },
      (error) => {
        isMounted() &&
          callId === lastCallId.current &&
          set({ data: null, error: error, loading: false });
        //console.log('Error:', error, isMounted(), callId === lastCallId.current, callId)
        return error;
      }
    );
  }, deps);

  return { ...state, launch, reset };
}
