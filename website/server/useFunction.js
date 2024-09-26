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

        return error;
      }
    },
    [fn, ...deps, isMounted]
  );

  return { ...state, launch, reset };
}

/**
 * Polls a server function repeatedly until a condition is met (i.e., the server returns `{status: 'done'}`),
 * or the maximum number of attempts is reached. Progress updates, success, and errors are handled through callbacks.
 * The server function is expected to return a JSON object with at least a `status` field, which should be 'done' or 'error' when the process completes.
 *
 * @param {function} serverFunction - The asynchronous function that polls the server and returns a status object.
 * @param {number} [maxAttempts=100] - The maximum number of polling attempts before timing out. Defaults to 100.
 * @param {number} [latency=5000] - The delay in milliseconds between each polling attempt. Defaults to 5000 ms (5 seconds).
 * @param {function} onProgress - Callback function that is called on each attempt, passed the attempt number and current server response.
 * @param {function} onSuccess - Callback function that is called when the status is 'done', passed the final server result.
 * @param {function} onError - Callback function that is called if polling encounters an error or reaches the maximum attempts.
 *
 * @example
 * pollServer(
 *   serverFunction = () => server.document_get_translation('document_12345'),
 *   maxAttempts = 50,
 *   latency = 3000,
 *   onProgress = (attemptNumber, result) => console.log(`Attempt ${attemptNumber}:`, result),
 *   onSuccess = ({status:'done',result:data}) => console.log(`Translation completed!`, data),
 *   onError = ({status:'error',detail:err) => console.error(`Error: ${er}`)
 * );
 *
 * Logic:
 * - The function continuously polls the server function until the status field in the response is 'done' or the maximum
 *   number of attempts is reached (`maxAttempts`).
 * - On each polling attempt, if the status is still in progress, the `onProgress` callback is triggered with the current attempt number
 *   and the result returned from the server.
 * - If the status is 'done', the `onSuccess` callback is called with the final result from the server.
 * - If an error occurs during polling or the maximum attempts are reached, the `onError` callback is invoked with an error message.
 */
export const pollServer = async (
  serverFunction,
  maxAttempts = 100,
  latency = 5000,
  onProgress,
  onSuccess,
  onError
) => {
  let attempts = 0;

  const poll = async () => {
    if (attempts >= maxAttempts) {
      onError(`Polling timed out after ${maxAttempts} attempts.`);
      return;
    }

    attempts++;
    try {
      const result = await serverFunction();
      console.log(`Polling #${attempts}:`, result);
      if (result.status === "done") {
        console.log("polling finished", result);
        onSuccess(result);
      } else {
        if (result.status === "error") {
          console.log("polling errored", result);
          onError(result);
        } else {
          onProgress(attempts, result);
          console.log(
            "will request new polling in " + latency / 1000 + " seconds"
          );
          setTimeout(poll, latency);
        }
      }
    } catch (error) {
      console.log("polling errored due to network", error);
      onError({ status: "error", detail: error });
    }
  };

  poll();
};
