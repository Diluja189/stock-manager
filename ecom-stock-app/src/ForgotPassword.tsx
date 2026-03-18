import React, { useState } from "react";
import { Link } from "react-router-dom";
import "./Login.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  
  const [error, setError] = useState("");
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Email, 2: OTP + New Password, 3: Success
  const [isLoading, setIsLoading] = useState(false);

  function validateEmail() {
    if (!email.trim()) {
      return "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return "Please enter a valid email address.";
    }
    return "";
  }

  function validateOTP() {
    if (!otp.trim() || otp.trim().length !== 6) {
      return "Please enter a valid 6-digit OTP.";
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      return "Password must be at least 6 characters.";
    }
    return "";
  }

  async function handleSendOTP(e: React.FormEvent) {
    e.preventDefault();
    const err = validateEmail();
    setError(err);
    if (err) return;

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok) {
        setStep(2);
        setError("");
      } else {
        setError(data.error || "Unable to send OTP.");
      }
    } catch (err) {
      setIsLoading(false);
      setError("Unable to connect to server. Is the backend running?");
    }
  }

  async function handleVerifyOTP(e: React.FormEvent) {
    e.preventDefault();
    const err = validateOTP();
    setError(err);
    if (err) return;

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
            email: email.trim(), 
            otp: otp.trim(), 
            newPassword: newPassword 
        }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok) {
        setStep(3);
        setError("");
      } else {
        setError(data.error || "Unable to verify OTP.");
      }
    } catch (err) {
      setIsLoading(false);
      setError("Unable to connect to server.");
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

        {step === 3 ? (
          <div className="login-welcome">
            <h2 className="login-welcome-title">Success!</h2>
            <p className="login-welcome-sub">
              Your password has been successfully reset.
            </p>
            <div style={{ marginTop: "2rem" }}>
              <Link to="/login" className="login-btn" style={{ textAlign: "center", display: "block", textDecoration: "none" }}>
                Return to Login
              </Link>
            </div>
          </div>
        ) : step === 2 ? (
          <>
            <div className="login-welcome">
              <h2 className="login-welcome-title">Enter OTP</h2>
              <p className="login-welcome-sub">We've sent a 6-digit OTP to <strong>{email}</strong>.</p>
            </div>

            <form className="login-form" onSubmit={handleVerifyOTP} noValidate>
              <div className={`login-field${error && error.includes('OTP') ? " login-field--error" : ""}`}>
                <label className="login-label">OTP</label>
                <div className="login-input-wrapper">
                    <span className="login-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                    </span>
                  <input
                    type="text"
                    className="login-input"
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    maxLength={6}
                  />
                </div>
              </div>

              <div className={`login-field${error && error.includes('Password') ? " login-field--error" : ""}`}>
                <label className="login-label">New Password</label>
                <div className="login-input-wrapper">
                    <span className="login-input-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4v-3.286l5.742-5.742C8.5 11.5 8.5 10 10.5 8.5" />
                        </svg>
                    </span>
                  <input
                    type="password"
                    className="login-input"
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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

              <button type="submit" className={`login-btn${isLoading ? " login-btn--loading" : ""}`} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <span className="login-spinner" /> Verifying…
                  </>
                ) : (
                  <>Verify OTP & Reset Password</>
                )}
              </button>

              <div style={{ textAlign: "center", marginTop: "1rem" }}>
                <button 
                  type="button" 
                  onClick={() => setStep(1)} 
                  className="login-forgot" 
                  style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "inherit", fontSize: "inherit", padding: 0 }}
                >
                   Use a different email
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="login-welcome">
              <h2 className="login-welcome-title">Reset password</h2>
              <p className="login-welcome-sub">Enter your email and we'll send you an OTP to reset your password.</p>
            </div>

            <form className="login-form" onSubmit={handleSendOTP} noValidate>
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
                    Sending OTP…
                  </>
                ) : (
                  <>Send OTP</>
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
