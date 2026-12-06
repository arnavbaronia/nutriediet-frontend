import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "../styles/Signup.css";
import {
  API_BASE_URL,
  API_ENDPOINTS,
  STORAGE_KEYS,
  USER_TYPES,
} from "../utils/constants";
import { validateEmail } from "../utils/passwordValidator";

const Signup = () => {
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    user_type: USER_TYPES.CLIENT,
  });

  const [verifyPassword, setVerifyPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showVerifyPassword, setShowVerifyPassword] = useState(false);
  const [error, setError] = useState(null);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [signupToken, setSignupToken] = useState(null);

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(null);

    if (!validateEmail(formData.email)) {
      setError("Please enter a valid email address");
      return;
    }

    if (formData.password !== verifyPassword) {
      setError("Passwords do not match. Please verify your password.");
      return;
    }

    const payload = {
      ...formData,
      name: `${formData.first_name.trim()} ${formData.last_name.trim()}`.trim(),
    };

    try {
      const response = await axios.post(
        `${API_BASE_URL}${API_ENDPOINTS.SIGNUP}`,
        payload
      );

      const { token } = response.data?.created || response.data || {};

      localStorage.setItem(STORAGE_KEYS.FIRST_NAME, formData.first_name);
      localStorage.setItem(STORAGE_KEYS.LAST_NAME, formData.last_name);

      setSignupToken(token);
      setSignupSuccess(true);
    } catch (err) {
      const data = err.response?.data || {};
      setError(
        data.err || data.error || "Signup failed. Please try again."
      );
    }
  };

  return (
    <div className="signup-wrapper">
      {signupSuccess ? (
        <div className="signup-form signup-success-container">
          <h1>Account Created Successfully!</h1>

          <p className="signup-success-message">
            Your account has been created successfully.
          </p>

          <p>
            You can proceed further once your account is activated by the
            dietitian.
          </p>

          <button
            type="button"
            className="submit-buttonk"
            onClick={() =>
              navigate(`/create_profile/${formData.email}`, {
                state: { token: signupToken },
              })
            }
          >
            Continue to Profile Creation
          </button>
        </div>
      ) : (
      <form onSubmit={handleSignup} className="signup-form">
        <h1>Sign-Up</h1>

        {error && <p className="error-message">{error}</p>}

        <input
          type="text"
          name="first_name"
          placeholder="First Name"
          value={formData.first_name}
          onChange={handleChange}
          className="input-field"
          required
        />

        <input
          type="text"
          name="last_name"
          placeholder="Last Name"
          value={formData.last_name}
          onChange={handleChange}
          className="input-field"
          required
        />

        <input
          type="email"
          name="email"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
          className="input-field"
          required
        />

        {/* Password */}
        <div className="password-input-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            className="input-field"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <i className={`fa ${showPassword ? "fa-eye-slash" : "fa-eye"}`} />
          </button>
        </div>

        {/* Verify Password */}
        <div className="password-input-wrapper">
          <input
            type={showVerifyPassword ? "text" : "password"}
            placeholder="Verify Password"
            value={verifyPassword}
            onChange={(e) => setVerifyPassword(e.target.value)}
            className="input-field"
            required
          />

          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowVerifyPassword(!showVerifyPassword)}
            aria-label={
              showVerifyPassword
                ? "Hide verification password"
                : "Show verification password"
            }
          >
            <i
              className={`fa ${
                showVerifyPassword ? "fa-eye-slash" : "fa-eye"
              }`}
            />
          </button>
        </div>

        <div className="login-redirect">
          Already have an account?{" "}
          <span onClick={() => navigate("/login")}>Log in</span>
        </div>

        <button type="submit" className="submit-buttonk">
          Sign Up
        </button>
      </form>
      )}
    </div>
  );
};

export default Signup;