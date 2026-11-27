
import { useState } from "react";
import "./App.css";

function App() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="login-page">
      <div className="login-container">

        <div className="brand">
          <div className="brand-icon">✦</div>
          <h1>
            PulseWorks<span>-AI</span>
          </h1>
        </div>

        <div className="login-card">
          <div className="login-heading">
            <h2>Welcome Back!</h2>
            <p>Sign in to continue to your account</p>
          </div>

          <form onSubmit={(e) => e.preventDefault()}>

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>

              <div className="password-box">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  required
                />

                <button
                  type="button"
                  className="show-password"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="forgot-password">
              <a href="#forgot-password">Forgot Password?</a>
            </div>

            <button type="submit" className="login-button">
              Login
            </button>

          </form>

          <p className="register-text">
            Don't have an account?{" "}
            <a href="#register">Create Account</a>
          </p>
        </div>

        

      </div>
    </main>
  );
}

export default App;
