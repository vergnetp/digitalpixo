/**
 * SmartInput component renders an input field with an attached button on the right side,
 * styled using Bootstrap's input group classes.
 *
 * @param {Object} style - Optional styling for the input field.
 * @param {string} type - Specifies the input field type, such as "text" or "password".
 * @param {string} className - Additional CSS classes for styling the input.
 * @param {string} name - Name for the input.
 * @param {string} placeholder - Placeholder text for the input field.
 * @param {string} buttonLabel - Text label displayed on the button.
 * @param {string} buttonBackgroundColor - Background color for the button.
 * @param {string} buttonTextColor - Color of the button text.
 * @param {boolean} disabled - Disables the button when true.
 * @param {boolean} loading - Shows a loading spinner on the button when true.
 * @param {Function} onClick - Callback function to handle button click event.
 * @param {Function} onChange - Callback function to handle input change event.
 * @param {Function} onBlur - Callback function to handle input blur event.
 *
 * @returns {JSX.Element} SmartInput component with a stylized input field and button inside it.
 */
export const SmartInput = ({
  style = { width: "224px" },
  type = "text",
  name = "",
  className = "",
  placeholder,
  buttonLabel,
  buttonBackgroundColor = "#4285f4",
  buttonTextColor = "#fff",
  disabled: disabled = false,
  loading = false,
  onClick,
  onChange,
  onBlur,
}) => {
  return (
    <div className="input-group" style={style}>
      <input
        type={type}
        name={name}
        onChange={onChange}
        onBlur={onBlur}
        className={`form-control ${className}`}
        placeholder={placeholder}
      />

      <button
        type="button"
        className="btn btn-outline-secondary"
        onClick={(e) => {
          if (!loading && !disabled && onClick) onClick();
        }}
        style={{
          backgroundColor: buttonBackgroundColor,
          color: buttonTextColor,
        }}
        disabled={disabled || loading}
      >
        {loading ? (
          <span
            className="spinner-border spinner-border-sm"
            role="status"
            aria-hidden="true"
          ></span>
        ) : (
          buttonLabel
        )}
      </button>
    </div>
  );
};
