import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";
import logo from "./assets/logo.png";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [adminExists, setAdminExists] = useState<boolean | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string; general?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [touched, setTouched] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const navigate = useNavigate();

  React.useEffect(() => {
    fetch("http://localhost:5000/api/check-admin")
      .then(res => res.json())
      .then(data => {
        setAdminExists(data.adminExists);
        if (data.adminExists === false) {
          setRole("admin"); // Force first user to be admin
        } else {
          setRole("user"); // Force subsequent users to be normal users
        }
      })
      .catch(err => console.error("Could not check admin status:", err));
  }, []);

  function validate() {
    const errs: { name?: string; email?: string; password?: string } = {};
    if (!name.trim()) {
      errs.name = "Name is required.";
    }
    if (!email.trim()) {
      errs.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Please enter a valid email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }
    return errs;
  }

  function handleBlur(field: "name" | "email" | "password") {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validate());
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true });
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setIsLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password, role }),
      });

      const data = await response.json();
      setIsLoading(false);

      if (response.ok) {
        navigate("/login");
      } else {
        setErrors({ general: data.error || "Registration failed" });
      }
    } catch (err) {
      setIsLoading(false);
      setErrors({ general: "Unable to connect to server. Is the backend running?" });
    }
  }

  const liveErrors = touched.name || touched.email || touched.password ? validate() : {};

  return (
    <div className="login-root">
      <div className="login-blob login-blob-1" />
      <div className="login-blob login-blob-2" />

      <div className="login-card">
        <div className="login-brand">
          <img src={logo} alt="Stock Manager Logo" className="login-hero-logo" />
          <h1 className="login-brand-title">Stock Manager</h1>
          <p className="login-brand-sub">Create your account</p>
        </div>

        <div className="login-welcome">
          <h2 className="login-welcome-title">Sign Up</h2>
          <p className="login-welcome-sub">Join us to start managing your stock.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          {errors.general && (
            <div className="login-error-summary">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon-lg">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errors.general}</span>
            </div>
          )}

          <div className={`login-field${liveErrors.name ? " login-field--error" : ""}`}>
            <label htmlFor="register-name" className="login-label">
              Full Name
            </label>
            <div className="login-input-wrapper">
              <span className="login-input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />
                </svg>
              </span>
              <input
                id="register-name"
                type="text"
                className="login-input"
                placeholder="John Doe"
                value={name}
                autoComplete="name"
                onChange={(e) => {
                  setName(e.target.value);
                  if (touched.name) setErrors(validate());
                }}
                onBlur={() => handleBlur("name")}
              />
            </div>
            {liveErrors.name && (
              <p className="login-error-msg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {liveErrors.name}
              </p>
            )}
          </div>

          <div className={`login-field${liveErrors.email ? " login-field--error" : ""}`}>
            <label htmlFor="register-email" className="login-label">
              Email Address
            </label>
            <div className="login-input-wrapper">
              <span className="login-input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </span>
              <input
                id="register-email"
                type="email"
                className="login-input"
                placeholder="you@example.com"
                value={email}
                autoComplete="email"
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (touched.email) setErrors(validate());
                }}
                onBlur={() => handleBlur("email")}
              />
            </div>
            {liveErrors.email && (
              <p className="login-error-msg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {liveErrors.email}
              </p>
            )}
          </div>

          <div className={`login-field${liveErrors.password ? " login-field--error" : ""}`}>
            <label htmlFor="register-password" className="login-label">
              Password
            </label>
            <div className="login-input-wrapper">
              <span className="login-input-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 11V7a5 5 0 0110 0v4" />
                </svg>
              </span>
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                className="login-input login-input--password"
                placeholder="Create a password"
                value={password}
                autoComplete="new-password"
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (touched.password) setErrors(validate());
                }}
                onBlur={() => handleBlur("password")}
              />
              <button
                type="button"
                className="login-eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
            {liveErrors.password && (
              <p className="login-error-msg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                {liveErrors.password}
              </p>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="register-role" className="login-label">
              Account Role
            </label>
            <div className="login-input-wrapper">
              <select
                id="register-role"
                className="login-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={adminExists !== null} // Disable dropdown once we know the state
                style={{ appearance: "none", cursor: adminExists !== null ? "not-allowed" : "pointer", opacity: adminExists !== null ? 0.7 : 1 }}
              >
                {adminExists === false ? (
                  <option value="admin">Admin (First User)</option>
                ) : (
                  <option value="user">User</option>
                )}
              </select>
              <div style={{ position: "absolute", right: "1rem", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: "1.25rem", height: "1.25rem", color: "var(--login-muted)", opacity: adminExists !== null ? 0.5 : 1 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className={`login-btn${isLoading ? " login-btn--loading" : ""}`}
            disabled={isLoading}
            style={{ marginTop: "1rem" }}
          >
            {isLoading ? (
              <>
                <span className="login-spinner" />
                Signing up…
              </>
            ) : (
              <>
                Sign Up
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="login-btn-arrow">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </>
            )}
          </button>
          
          <div style={{ textAlign: "center", marginTop: "1rem" }}>
            <span style={{ fontSize: "14px", color: "var(--login-muted)" }}>Already have an account? </span>
            <Link to="/login" className="login-forgot" style={{ display: "inline-block", marginTop: 0 }}>
              Sign In
            </Link>
          </div>
        </form>

        <p className="login-footer">Protected by end-to-end encryption &middot; Admin access only</p>
      </div>
    </div>
  );
}
