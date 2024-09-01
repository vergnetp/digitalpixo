import { useState, useCallback } from "react";
import { useMountedState } from "./mounted";
import * as utils from "../utils";

/**
 * Validates an email address based on common email validation rules.
 *
 * This function checks whether the email address conforms to a standard format.
 * It uses a regular expression to validate the email address structure.
 *
 * @param {string} email - The email address to validate.
 * @returns {string|null} - Returns an error message string if validation fails, or `null` if the email is valid.
 */
export const validateEmail = (email) => {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

  if (!emailRegex.test(email)) {
    return "Email address is not valid.";
  }
  return null;
};

/**
 * Validates a form field based on the provided parameters.
 *
 * This function checks if the field value meets the required length constraints
 * and if the field is required.
 *
 * @param {string} name - The name of the field being validated.
 * @param {string} [value=""] - The value of the field to validate.
 * @param {number} [minLength=1] - The minimum length required for the field value.
 * @param {number} [maxLength=50] - The maximum length allowed for the field value.
 * @returns {string|null} - Returns an error message string if validation fails, or `null` if the field is valid.
 */
export const validateField = (
  name,
  value = "",
  minLength = 1,
  maxLength = 50
) => {
  if (minLength > 0 && !value) {
    return `${name} is required.`;
  }
  if (value.length > maxLength) {
    return `${name} is limited to ${maxLength} characters.`;
  }
  return null;
};

/**
 * Custom hook for managing form state with validation.
 *
 * This hook provides a way to manage form state, validate input fields, and reset the form.
 * It also prevents updates on unmounted components using the `useMountedState` hook.
 *
 * Usage:
 * const { form, validationError, validationErrors, handleInput, resetForm } =  useForm({email: null});
 *
 * <input name='email' onBlur={e=>handleInput(e, 0, 50, value => value === 'foo' ? 'Not valid.' : null)}/>
 *
 * <button disabled={!!validationError} onClick={e => sendToServer(form)}>Submit</button>
 *
 * @param {Object} [initialForm={}] - The initial state of the form fields.
 * @returns {Object} - An object containing the form state, a validation error (if any), an object holding errors for each field of the form, an input handler, and a reset function.
 */
export const useForm = (initialForm = {}) => {
  const isMounted = useMountedState();
  const initialState = {
    form: initialForm,
    validationError: null,
    validationErrors: {},
  };
  const [state, setState] = useState(initialState);

  /**
   * Resets the form state to its initial values.
   */
  const resetForm = useCallback(() => {
    if (isMounted()) {
      setState(initialState);
    }
  }, [isMounted, initialState]);

  /**
   * Handles input changes and validates the field.
   *
   * @param {Object} e - The input change/blur event.
   * @param {number} [minLength=1] - The minimum length required for the field value.
   * @param {number} [maxLength=50] - The maximum length allowed for the field value.
   * @param {Function} [extraValidation=null] - An additional validation function that takes the field value and returns an error message string or `null`.
   */
  const handleInput = useCallback(
    (e, minLength = 1, maxLength = 50, extraValidation = null) => {
      if (!isMounted()) return;

      const { name, value } = e.target;
      let error = validateField(name, value, minLength, maxLength);

      if (name === "email" && !error) {
        error = validateEmail(value);
      }

      if (!error && typeof extraValidation === "function") {
        error = extraValidation(value);
      }

      setState((prevState) => {
        const newValidationErrors = {
          ...prevState.validationErrors,
          [name]: error,
        };

        const currentValidationError =
          String(prevState.validationError) ===
            String(prevState.validationErrors[name]) ||
          !Object.hasOwn(prevState.validationErrors, name)
            ? error
            : prevState.validationError;

        return {
          form: { ...prevState.form, [name]: value },
          validationError: currentValidationError,
          validationErrors: newValidationErrors,
        };
      });
    },
    [isMounted]
  );

  return {
    ...state,
    validationError: state.validationError
      ? utils.clone(state.validationError)
      : null,
    handleInput,
    resetForm,
  };
};
