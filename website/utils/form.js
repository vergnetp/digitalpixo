import { useState, useCallback } from "react";
import { useMountedState } from "./mounted";
import * as utils from "../utils";

/**
 * Validates an email address based on standard validation rules.
 *
 * @param {string} email - The email address to validate.
 * @returns {string|null} - Returns an error message if validation fails, or `null` if the email is valid.
 */
export const validateEmail = (email) => {
  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

  if (!emailRegex.test(email)) {
    return "Email address is not valid.";
  }

  // Reuse validateField for additional validation
  return validateField("Email address", email, 0, 50);
};

/**
 * Validates a form field based on length constraints and required status.
 *
 * @param {string} name - The name of the field being validated.
 * @param {string} [value=""] - The value of the field to validate.
 * @param {number} [minLength=1] - The minimum length required for the field value.
 * @param {number} [maxLength=50] - The maximum length allowed for the field value.
 * @returns {string|null} - Returns an error message if validation fails, or `null` if the field is valid.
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
 * This hook provides form state management, field validation, and reset functionality.
 *
 * Note: If the form has an email field, validateEmail will be called on top of validateForm.
 *
 * @param {Object} [initialForm={}] - The initial state of the form fields.
 * @param {Function|null} [validateForm=null] - A custom form validation function. Takes the form (e.g. {name:'phil'}) and returns the errors object (e.g. {name:'bad name'}).
 * @returns {Object} - An object {form, validationError, validationErrors, handleInput, validateAll, reset}
 *
 * - validationError: the latest error (i.e. of the latets field modified by user)
 * - validationErrors: dictionary of errors (e.g. {'name':'bad name'})
 * - handleInput: to be passed to onChange or onBlur of the input, which has to have a name (handleInut modify the form based on the name/value of the input)
 * - validateAll: could be called upon submit of the form (especially if not using onChange/onBlur, or if validation requires analysis of multiple fields)
 * - reset: to rest the form to initialForm
 */
export const useForm = (initialForm = {}, validateForm = null) => {
  const isMounted = useMountedState();
  const [state, setState] = useState({
    form: initialForm,
    validationError: null,
    validationErrors: {},
  });

  /**
   * Resets the form state to its initial values.
   */
  const resetForm = useCallback(() => {
    if (isMounted()) {
      setState({
        form: initialForm,
        validationError: null,
        validationErrors: {},
      });
    }
  }, [isMounted, initialForm]);

  /**
   * Handles input changes and validates the field.
   *
   * @param {Object} e - The input change/blur event.
   */
  const handleInput = useCallback(
    (e) => {
      if (!isMounted()) return;
      const { name, value } = e.target;
      setState((prevState) => {
        const updatedForm = { ...prevState.form, [name]: value };
        const validationErrors = validateFormAndEmail(updatedForm);
        const validationError = Object.values(validationErrors).find(
          (err) => err !== null
        );

        return {
          form: updatedForm,
          validationError,
          validationErrors,
        };
      });
    },
    [isMounted]
  );

  /**
   * Validates the entire form including the email field.
   *
   * @param {Object} form - The form object to validate.
   * @returns {Object} - An object containing validation errors for each field.
   */
  const validateFormAndEmail = (form) => {
    let errors = validateForm ? validateForm(form) : {};

    if (Object.hasOwn(form, "email")) {
      errors.email = validateEmail(form.email);
    }
    return errors;
  };

  /**
   * Validates all form fields and updates the state with validation errors.
   *
   * @returns {string|null} - The first validation error found, or `null` if all fields are valid.
   */
  const validateAll = useCallback(() => {
    const validationErrors = validateFormAndEmail(state.form);
    const validationError = Object.values(validationErrors).find(
      (err) => err !== null
    );

    setState((prevState) => ({
      ...prevState,
      validationError,
      validationErrors,
    }));

    return validationError;
  }, [state.form]);

  return {
    ...state,
    validationError: state.validationError
      ? utils.clone(state.validationError)
      : null,
    handleInput,
    validateAll,
    resetForm,
  };
};

/**
 * Example component showcasing the useForm hook.
 */
export const SmartFormExample = () => {
  const validateForm = (form) => {
    const errors = { name: null, email: null };
    if (form.name === "phil") {
      errors.name = "Bad Name";
    }
    errors.name = errors.name || validateField("Name", form.name);
    return errors;
  };

  const { form, validationError, handleInput, validateAll, resetForm } =
    useForm({ name: "", email: "" }, validateForm);

  const [result, setResult] = useState(null);

  const handleSubmit = () => {
    if (!validateAll()) {
      setResult(JSON.stringify(form));
    }
  };

  return (
    <div>
      <label>Name:</label>
      <input name="name" onChange={handleInput} value={form.name} />

      <label>Email:</label>
      <input name="email" onChange={handleInput} value={form.email} />

      {validationError && <div className="error">{validationError}</div>}

      <button disabled={!!validationError} onClick={handleSubmit}>
        Submit
      </button>

      {result && <div className="result">{result}</div>}

      <button onClick={resetForm}>Reset</button>
    </div>
  );
};
