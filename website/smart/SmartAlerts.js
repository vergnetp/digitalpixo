import { useState, useEffect } from "react";

/**
 * Alert component that displays a dismissible message.
 *
 * @param {string} message - The message to display.
 * @param {boolean} dismissable - Whether the message can be dismissed.
 * @param {string} type - The type of alert (as defined in the css classes, e.g. 'success' or 'danger' or 'warning' if bootstrap is used).
 * @param {string} additionalClasses - Additional classes for the alert container.
 * @returns {JSX.Element|null} The rendered alert component or null if dismissed.
 */
const AlertMessage = ({
  message = "",
  dismissable = true,
  type = "danger",
  additionalClasses = "",
}) => {
  console.log(
    message,
    typeof message,
    message?.valueOf(),
    typeof message == "object" ? message?.valueOf() : message
  );
  const [isDismissed, setIsDismissed] = useState(false);
  const [currentMessage, setCurrentMessage] = useState(
    typeof message == "object" ? message?.valueOf() : message
  );

  useEffect(() => {
    setIsDismissed(false);
    setCurrentMessage(message);
  }, []);

  useEffect(() => {
    setIsDismissed(false);
    setCurrentMessage(message);
  }, [message]);

  if (currentMessage && !isDismissed) {
    return (
      <div
        className={`alert alert-${type} alert-dismissible ${additionalClasses}`}
      >
        <span
          dangerouslySetInnerHTML={{
            __html: currentMessage.replace(/^"(.*)"$/, "$1"),
          }}
        />
        {dismissable && (
          <button
            onClick={() => setIsDismissed(true)}
            type="button"
            className="btn-close"
            aria-label="Close"
          />
        )}
      </div>
    );
  }

  return null;
};

/**
 * SmartError component displays an error message that can be dismissed.
 *
 * @param {string} error - The error message to display.
 * @param {boolean} dismissable - Whether the error message can be dismissed.
 * @param {string} additionalClasses - Additional classes for the alert container.
 * @returns {JSX.Element|null} The rendered error message component or null if dismissed.
 */
export const SmartError = ({
  error = "",
  dismissable = true,
  additionalClasses = "",
}) => {
  return (
    <AlertMessage
      message={error}
      dismissable={dismissable}
      additionalClasses={additionalClasses}
      type="danger"
    />
  );
};

/**
 * SmartSuccess component displays a success message that can be dismissed.
 *
 * @param {string} message - The success message to display.
 * @param {boolean} dismissable - Whether the success message can be dismissed.
 * @param {string} additionalClasses - Additional classes for the alert container.
 * @returns {JSX.Element|null} The rendered success message component or null if dismissed.
 */
export const SmartSuccess = ({
  message = "",
  dismissable = true,
  additionalClasses = "",
}) => {
  return (
    <AlertMessage
      message={message}
      dismissable={dismissable}
      additionalClasses={additionalClasses}
      type="success"
    />
  );
};
