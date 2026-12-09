import { useState } from "react";
import api, { setSessionToken } from "../config/api";
import "./Login.css";

function Login({ onLogin, sessionError }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const response = await api.post("/auth/login", { email, password });
      if (typeof response.data.token !== "string" || !response.data.token) {
        throw new Error("The server did not return a session token.");
      }
      setSessionToken(response.data.token);
      onLogin(response.data.user);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to sign in. Check your connection."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          PulseWorks<span> AI</span>
        </div>
        <p className="login-eyebrow">WORKSPACE SIGN IN</p>
        <h1>Welcome back</h1>
        <p className="login-description">
          Sign in with your account to continue.
        </p>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label htmlFor="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {(errorMessage || sessionError) && (
            <p className="login-error" role="alert">
              {errorMessage || sessionError}
            </p>
          )}

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="login-footnote">
          Account access is managed by your administrator.
        </p>
      </section>
    </main>
  );
}

export default Login;
