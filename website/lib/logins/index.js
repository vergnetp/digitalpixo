"use client";
import { useEffect } from "react";
import {
  GoogleOAuthProvider,
  googleLogout,
  useGoogleLogin,
} from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { BiFacebook, BiGoogle } from "../../smart/SmartIcons";

// Style configuration for login buttons
const loginButtonStyle = {
  width: "280px",
  height: "40px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid #dadce0",
  borderRadius: "4px",
  cursor: "pointer",
  fontFamily: "'Google Sans',arial,sans-serif",
  fontSize: "14px",
  fontWeight: "500",
  color: "#3c4043",
  backgroundColor: "#fff",
  gap: "8px",
};

/**
 * Renders a Google Login button component with OAuth support.
 *
 * @param {string} id - Google Client ID required for authentication.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Optional custom styles for the button.
 * @param {string} className - Optional CSS classes for additional styling.
 * @param {Function} handleLogin - Callback invoked upon successful login, receiving user's email and name: (email, name) => {}
 * @returns {JSX.Element} GoogleLogin component with GoogleOAuthProvider.
 */
export const GoogleLogin = ({
  id,
  loading,
  disabled,
  buttonText = "Sign in with Google",
  style = loginButtonStyle,
  className = "",
  handleLogin = (email, name) => {},
}) => {
  if (loading) {
    return "loading...";
  }
  return (
    <GoogleOAuthProvider clientId={id}>
      <_GoogleLogin
        id={id}
        buttonText={buttonText}
        style={style}
        className={className}
        handleLogin={handleLogin}
      />
    </GoogleOAuthProvider>
  );
};

/**
 * Internal Google Login button handling actual login and response decoding.
 *
 * @param {string} id - Google Client ID.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Custom button styles.
 * @param {string} className - Additional CSS classes.
 * @param {Function} handleLogin - Callback for login, receives email and name: (email, name) => {}
 * @returns {JSX.Element} Clickable Google login button.
 */
const _GoogleLogin = ({
  id,
  buttonText,
  style = loginButtonStyle,
  className = "",
  handleLogin = (email, name) => {},
}) => {
  const login = useGoogleLogin({
    onSuccess: (response) => {
      const token = response.credential;
      const decoded = jwtDecode(token);
      const email = decoded.email;
      const name = decoded.name;
      handleLogin(email, name);
    },
    onError: (err) => console.error("Google login error:", err),
  });

  return (
    <div
      onClick={() => login()}
      style={{ ...loginButtonStyle, ...style }}
      className={className}
    >
      <BiGoogle color="#3b5998" size="20" />
      <span>{buttonText}</span>
    </div>
  );
};

/**
 * Renders a Facebook Login button with SDK initialization and login handling.
 *
 * @param {string} id - Facebook App ID required for authentication.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Optional custom styles for the button.
 * @param {string} className - Optional CSS classes for additional styling.
 * @param {Function} handleLogin - Callback for handling login, receives user's email and name.
 * @returns {JSX.Element} Facebook Login button component.
 */
export const FacebookLogin = ({
  id,
  loading,
  disabled,
  buttonText = "Sign in with Facebook",
  style = loginButtonStyle,
  className = "",
  handleLogin = (email, name) => {},
}) => {
  useEffect(() => {
    // Initialize Facebook SDK asynchronously
    window.fbAsyncInit = function () {
      window.FB.init({
        appId: id,
        cookie: true,
        xfbml: true,
        version: "v16.0",
      });
    };

    // Load the Facebook SDK script dynamically
    (function (d, s, id) {
      if (d.getElementById(id)) return;
      const js = d.createElement(s);
      js.id = id;
      js.src = "https://connect.facebook.net/en_US/sdk.js";
      const fjs = d.getElementsByTagName(s)[0];
      fjs.parentNode.insertBefore(js, fjs);
    })(document, "script", "facebook-jssdk");
  }, [id]);

  // Function to handle Facebook login and capture user details
  const handleFacebookLogin = () => {
    window.FB.login(
      (response) => {
        if (response.authResponse) {
          window.FB.api("/me", { fields: "name,email" }, (userInfo) => {
            handleLogin(userInfo.email, userInfo.name);
          });
        } else {
          console.warn("User cancelled login or did not fully authorize.");
        }
      },
      { scope: "email,public_profile" }
    );
  };
  if (loading) return "loading..";
  return (
    <div
      onClick={handleFacebookLogin}
      style={{ ...loginButtonStyle, ...style }}
      className={className}
    >
      <BiFacebook color="#3b5998" size="20" />
      <span>{buttonText}</span>
    </div>
  );
};

/**
 * Logout button component that component that logs out the user from Google.
 *
 * @param {Function} handleLogout - Callback for additional actions after logout.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Custom button styles.
 * @param {string} className - Additional CSS classes.
 * @returns {JSX.Element} Logout button component.
 */
export const GoogleLogoutButton = ({
  handleLogout = () => {},
  buttonText = "Logout",
  style = loginButtonStyle,
  className = "",
}) => {
  return (
    <div
      onClick={(e) => {
        googleLogout();
        handleLogout();
      }}
      style={{ ...loginButtonStyle, ...style }}
      className={className}
    >
      <span>{buttonText}</span>
    </div>
  );
};

/**
 * FacebookLogoutButton component that logs out the user from Facebook.
 *
 * @param {Function} handleLogout - Callback for additional actions after logout.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Custom button styles.
 * @param {string} className - Additional CSS classes.
 * @returns {JSX.Element} Facebook Logout button component.
 */
export const FacebookLogoutButton = ({
  handleLogout = () => {},
  buttonText = "Logout from Facebook",
  style = loginButtonStyle,
  className = "",
}) => {
  const handleFacebookLogout = () => {
    window.FB.logout((response) => {
      console.log("User logged out from Facebook:", response);
      handleLogout();
    });
  };

  return (
    <div
      onClick={handleFacebookLogout}
      style={{ ...loginButtonStyle, ...style }}
      className={className}
    >
      <span>{buttonText}</span>
    </div>
  );
};
