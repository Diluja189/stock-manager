import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import "./Login.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isSent, setIsSent] = useState(false);
  const [resetLink, setResetLink] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  function validate() {
    if (!email.trim()) {
      return "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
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
      const response = await fetch("http://localhost:5000/api/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok) {
        setResetLink(data.resetLink);
        setIsSent(true);
      } else {
        setError(data.error || "Unable to send reset email.");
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
          <div className="login-logo-wrapper">
            <img src="/logo.png" alt="Stock Manager Logo" className="login-logo-img" />
          </div>
          <div>
            <h1 className="login-brand-title">Stock Manager</h1>
            <p className="login-brand-sub">E-commerce Admin Dashboard</p>
          </div>
        </div>

        {isSent ? (
          <div className="login-welcome">
            <h2 className="login-welcome-title">Check your email</h2>
            <p className="login-welcome-sub">
              We've sent a password reset link to <strong>{email}</strong>. Please check your inbox (and spam folder).
            </p>
            <div style={{ marginTop: "2rem" }}>
              <Link to="/login" className="login-forgot" style={{ textAlign: "center", display: "block" }}>
                Return to Login
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="login-welcome">
              <h2 className="login-welcome-title">Reset password</h2>
              <p className="login-welcome-sub">Enter your email and we'll send you a link to reset your password.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className={`login-field${error ? " login-field--error" : ""}`}>
                <label htmlFor="reset-email" className="login-label">
                  Email Address
                </label>
                <div className="login-input-wrapper">
                  <span className="login-input-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </span>
                  <input
                    id="reset-email"
                    type="email"
                    className="login-input"
                    placeholder="admin@stockmanager.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                {error && (
                  <p className="login-error-msg">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                      <line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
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
                    Sending link…
                  </>
                ) : (
                  <>Send Reset Link</>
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
