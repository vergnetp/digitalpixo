"use client";
import { useCallback, useRef, useState, useEffect } from "react";
import * as utils from "../utils";

/**
 * A custom hook that wraps an asynchronous function, providing state management for loading, success, and error states.
 *
 * This hook is useful for managing the state of a server call or any asynchronous operation. It tracks whether the operation
 * is in progress (`serverWorking`), whether it succeeded (`data`), or whether it failed (`serverError`).
 *
 * Note that the operation is only started if launch is called.
 *
 * Usage:
 * const { data, serverError, serverWorking, launch, reset } = useFunction(myAsyncFunction);
 *
 * launch(arg1, arg2)
 *
 * @param {Function} fn - The asynchronous function to be wrapped. This function should return a Promise  or throw an error that can be converted to a string.
 * @param {Array} [deps=[]] - The list of dependencies for the `useCallback` hook. The wrapped function will be re-created if any of these change.
 * @returns {Object} - An object containing the current state (`data`, `serverError`, `serverWorking`),
 *                     a function to trigger the async operation (`launch`), and a function to reset the state (`reset`).
 */
export function useFunction(fn, deps = []) {
  const lastCallId = useRef(0);
  const isMounted = utils.useMountedState();
  const [state, setState] = useState({
    data: null,
    serverError: null,
    serverWorking: false,
  });

  /**
   * Resets the state to its initial values: no data, no error, and not loading.
   */
  const reset = useCallback(() => {
    if (isMounted()) {
      setState({ data: null, serverError: null, serverWorking: false });
    }
  }, [isMounted]);

  /**
   * Triggers the wrapped asynchronous function, managing its loading, success, and error states.
   *
   * @param {...any} args - The arguments to pass to the async function `fn`.
   * @returns {Promise<any>} - The result of the async function, either resolved data or the error caught.
   */
  const launch = useCallback(
    async (...args) => {
      const callId = ++lastCallId.current;

      if (!state.serverWorking) {
        setState((prevState) => ({ ...prevState, serverWorking: true }));
      }

      try {
        const value = await fn(...args);

        if (isMounted() && callId === lastCallId.current) {
          setState({
            data: utils.clone(value),
            serverError: null,
            serverWorking: false,
          });
        }

        return value;
      } catch (error) {
        if (isMounted() && callId === lastCallId.current) {
          setState({
            data: null,
            serverError: utils.clone(error),
            serverWorking: false,
          });
        }

        return Promise.reject(error);
      }
    },
    [fn, ...deps, isMounted]
  );

  return { ...state, launch, reset };
}
