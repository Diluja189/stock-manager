import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./Login.css";
import logo from "./assets/logo.png";

export default function ResetPassword() {
  const { token } = useParams<{ token: string }>();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  function validate() {
    if (!newPassword) {
      return "New password is required.";
    } else if (newPassword.length < 6) {
      return "Password must be at least 6 characters.";
    }
    if (newPassword !== confirmPassword) {
      return "Passwords do not match.";
    }
    return "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validate();
    setError(err);
    if (err) return;

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok) {
        setIsSuccess(true);
      } else {
        setError(data.error || "Failed to reset password.");
      }
    } catch (err) {
      setIsLoading(false);
      setError("Unable to connect to server. Is the backend running?");
    }
  }

  return (
    <div className="login-root">
      <div className="login-blob login-blob-1" />
      <div className="login-blob login-blob-2" />

      <div className="login-card">
        <div className="login-brand">
          <img src={logo} alt="Stock Manager Logo" className="login-hero-logo" />
          <h1 className="login-brand-title">Stock Manager</h1>
          <p className="login-brand-sub">E-commerce Admin Dashboard</p>
        </div>

        {isSuccess ? (
          <div className="login-welcome">
            <h2 className="login-welcome-title">Success!</h2>
            <p className="login-welcome-sub">Your password has been successfully reset.</p>
            <div style={{ marginTop: "2rem" }}>
              <Link to="/login" className="login-btn" style={{ textDecoration: "none" }}>
                Sign In Now
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="login-welcome">
              <h2 className="login-welcome-title">Create new password</h2>
              <p className="login-welcome-sub">Your new password must be different from previous used passwords.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className={`login-field${error && error.includes('New password') ? " login-field--error" : ""}`}>
                <label htmlFor="reset-new-password" className="login-label">
                  New Password
                </label>
                <div className="login-input-wrapper">
                  <span className="login-input-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                  </span>
                  <input
                    id="reset-new-password"
                    type={showPassword ? "text" : "password"}
                    className="login-input login-input--password"
                    placeholder="Enter new password"
                    value={newPassword}
                    autoComplete="new-password"
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="login-eye-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <div className={`login-field${error && error.includes('match') ? " login-field--error" : ""}`}>
                <label htmlFor="reset-confirm-password" className="login-label">
                  Confirm Password
                </label>
                <div className="login-input-wrapper">
                  <span className="login-input-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
                    </svg>
                  </span>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? "text" : "password"}
                    className="login-input login-input--password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    autoComplete="new-password"
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                {error && (
                  <p className="login-error-msg">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                    {error}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className={`login-btn${isLoading ? " login-btn--loading" : ""}`}
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="login-spinner" />
                    Resetting…
                  </>
                ) : (
                  <>Reset Password</>
                )}
              </button>

              <div style={{ textAlign: "center", marginTop: "1rem" }}>
                <Link to="/login" className="login-forgot">
                  Back to Login
                </Link>
              </div>
            </form>
          </>
        )}

        <p className="login-footer">Protected by end-to-end encryption &middot; Admin access only</p>
      </div>
    </div>
  );
}
