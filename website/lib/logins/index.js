"use client";
import { useEffect, useState } from "react";
import {
  GoogleOAuthProvider,
  googleLogout,
  useGoogleLogin,
} from "@react-oauth/google";
import { BiFacebook, BiGoogle } from "../../smart/SmartIcons";
import { useTranslation } from "../languages/useTranslation";

const decodeToken = async (accessToken) => {
  const response = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  const data = await response.json();
  return { email: data.email, name: data.name };
};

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

const LoadingButton = ({ style }) => (
  <div style={{ cursor: "not-allowed", ...loginButtonStyle, ...style }}>
    Loading...
    <span
      className="spinner-border spinner-border-sm"
      role="status"
      aria-hidden="true"
    ></span>
  </div>
);

/**
 * Renders a Google Login button component with OAuth support.
 *
 * @param {string} id - Google Client ID required for authentication.
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Optional custom styles for the button.
 * @param {string} className - Optional CSS classes for additional styling.
 * @param {boolean} loading - Indicates if the button is in a loading state.
 * @param {boolean} disabled - Disables the button if true.
 * @param {Function} handleLogin - Callback for successful login, receives email and name.
 * @returns {JSX.Element} GoogleLogin component with GoogleOAuthProvider.
 */
export const GoogleLogin = ({
  id,
  loading,
  disabled = false,
  buttonText = "Sign in with Google",
  style = loginButtonStyle,
  className = "",
  handleLogin = (email, name) => {},
}) => {
  const { t } = useTranslation();
  const [logged, setLogged] = useState(false);
  if (loading) {
    return <LoadingButton style={style} />;
  }

  if (logged) {
    return (
      <div
        onClick={(e) => {
          googleLogout();
          setLogged(false);
        }}
        style={{ ...loginButtonStyle, ...style }}
        className={className}
      >
        <BiGoogle color="#3b5998" size="20" />
        <span>{`${t("Logout from")} Google`}</span>
      </div>
    );
  }

  return (
    <GoogleOAuthProvider clientId={id}>
      <_GoogleLogin
        buttonText={buttonText}
        style={style}
        className={className}
        disabled={disabled}
        handleLogin={(email, name) => {
          setLogged(true);
          handleLogin(email, name);
        }}
      />
    </GoogleOAuthProvider>
  );
};

/**
 * Internal Google Login button handling actual login and response decoding.
 *
 * @param {string} buttonText - Text displayed on the button.
 * @param {Object} style - Custom button styles.
 * @param {string} className - Additional CSS classes.
 * @param {boolean} disabled - Disables the button if true.
 * @param {Function} handleLogin - Callback for login, receives email and name: (email, name) => {}
 * @returns {JSX.Element} Clickable Google login button.
 */
const _GoogleLogin = ({
  buttonText,
  style = loginButtonStyle,
  className = "",
  disabled = false,
  handleLogin = (email, name) => {},
}) => {
  const login = useGoogleLogin({
    onSuccess: (response) => {
      const token = response.access_token;
      decodeToken(token).then((decoded) => {
        const email = decoded.email;
        const name = decoded.name;
        handleLogin(email, name);
      });
    },
    error_callback: (error) => {
      console.error("Error during login:", error);
    },
    onError: (err) => console.error("Google login error:", err),
  });

  return (
    <div
      onClick={() => {
        if (!disabled) login();
      }}
      style={{
        ...loginButtonStyle,
        ...style,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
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
  handleLogout = () => {},
}) => {
  const { t } = useTranslation();
  const [logged, setLogged] = useState(false);
  const [accessToken, setAccessToken] = useState(null);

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

  const handleFacebookLogin = () => {
    window.FB.login(
      (response) => {
        if (response.authResponse) {
          const token = response.authResponse.accessToken;
          setAccessToken(token);
          // Use the token in the API call to get user info
          window.FB.api(
            "/me",
            { fields: "name,email", access_token: token },
            (userInfo) => {
              handleLogin(userInfo.email, userInfo.name);
              setLogged(true);
            }
          );
        } else {
          console.warn("User cancelled login or did not fully authorize.");
        }
      },
      { scope: "email,public_profile" }
    );
  };

  const handleFacebookLogout = () => {
    if (accessToken) {
      window.FB.api(
        "/me/permissions",
        "delete",
        { access_token: accessToken },
        () => {
          window.FB.logout(() => {
            console.log("User logged out successfully.");
            handleLogout();
            setLogged(false);
            setAccessToken(null); // Clear access token on logout
          });
        }
      );
    } else {
      console.warn("No access token found for logout.");
    }
  };

  if (loading) return <LoadingButton style={style} />;

  if (logged)
    return (
      <div
        onClick={() => {
          if (!disabled) handleFacebookLogout();
        }}
        style={{
          ...loginButtonStyle,
          ...style,
          cursor: disabled ? "not-allowed" : "pointer",
        }}
        className={className}
      >
        <BiFacebook color="#3b5998" size="20" />
        <span>{`${t("Logout from")} Facebook`}</span>
      </div>
    );

  return (
    <div
      onClick={() => {
        if (!disabled) handleFacebookLogin();
      }}
      style={{
        ...loginButtonStyle,
        ...style,
        cursor: disabled ? "not-allowed" : "pointer",
      }}
      className={className}
    >
      <BiFacebook color="#3b5998" size="20" />
      <span>{buttonText}</span>
    </div>
  );
};
