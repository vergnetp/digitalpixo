import { useCallback, useRef, useState, useEffect } from "react"

export function useMountedState() {
    const mountedRef = useRef(false)
    const get = useCallback(() => mountedRef.current, [])
  
    useEffect(() => {
      mountedRef.current = true
  
      return () => {
        mountedRef.current = false
      }
    }, [])
  
    return get
  }

/**
 * Wrap an async function (e.g. call to server) so that it return data/error, but also a loading flag until resolution
 * Can be refreshed as needed by calling launch()
 * @param {*} fn The async function that needs to be wrapped
 * @param {*} deps list of dependencies. Defaults to []
 * @returns {*} {data, error, loading, launch} 
 */
export function useFunction(
  fn,
  deps = []
) {
  const lastCallId = useRef(0)
  const isMounted = useMountedState()
  const [state, set] = useState({ loading: false })

  const launch = useCallback((...args) => {
    const callId = ++lastCallId.current

    if (!state.loading) {
      set(prevState => ({ ...prevState, loading: true }))
    }

    return fn(...args).then(
      value => {
        console.log(value)
        isMounted() &&
          callId === lastCallId.current &&
          set({ data:value, loading: false })

        return value
      },
      error => {
        
        isMounted() &&
          callId === lastCallId.current &&
          set({ error:error, loading: false })
          console.log('Error:', error, isMounted(), callId === lastCallId.current, callId)
        return error
      }
    )
  }, deps)

  return {...state, launch}
}