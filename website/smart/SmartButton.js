/**
 * A versatile button component that handles loading, disabled state, and additional CSS classes.
 *
 * Usage:
 * <SmartButton
 *   text="Submit"
 *   loading={isLoading}
 *   disabled={isDisabled}
 *   onClick={handleSubmit}
 *   additionalClasses="my-custom-class"
 * />
 *
 * @param {string} text - The text to display on the button. Defaults to "Submit".
 * @param {boolean} loading - If `true`, a loading spinner will be shown next to the button text. Defaults to false.
 * @param {boolean} disabled - If `true`, the button will be disabled and unclickable. Defaults to false.
 * @param {Function|null} onClick - The function to call when the button is clicked. Defaults to null.
 * @param {string} className - Additional CSS classes to apply to the button container. Defaults to "".
 * @returns {JSX.Element} - The rendered button component.
 */
export const SmartButton = ({
  text = "Submit",
  loading = false,
  disabled = false,
  onClick = null,
  className = "",
  style = {},
  innerClassName = "btn-getstarted  position-relative ",
  children,
}) => (
  <div className={className}>
    <span
      title="button"
      type={"submit"}
      style={{
        marginLeft: "0px",
        cursor: disabled || loading ? "not-allowed" : "pointer",
        ...style,
      }}
      onClick={(e) => {
        if (!loading && !disabled && onClick) onClick();
      }}
      className={innerClassName}
    >
      {text}
      {loading ? (
        <span
          className="ms-2 spinner-border spinner-border-sm "
          role="status"
          aria-hidden="true"
        ></span>
      ) : (
        <span></span>
      )}
      {children && { ...children }}
    </span>
  </div>
);
