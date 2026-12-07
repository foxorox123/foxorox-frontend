import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
} from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate, useLocation } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeatPassword, setRepeatPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [resendAvailable, setResendAvailable] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const isValidEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleAuth = async () => {
    if (!isValidEmail(email)) return alert("Enter a valid email.");
    if (password.length < 6)
      return alert("Password must be at least 6 characters.");

    if (isRegistering) {
      if (password !== repeatPassword)
        return alert("Passwords do not match.");
      try {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password
        );
        await sendEmailVerification(userCredential.user);
        alert("Account created. Verify your email.");
        setResendAvailable(true);
      } catch (err) {
        alert("Registration error: " + err.message);
      }
    } else {
      try {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          password
        );
        if (!userCredential.user.emailVerified) {
          alert("Verify your email.");
          setResendAvailable(true);
          return;
        }
        alert("Login successful");
        navigate(from);
      } catch (err) {
        alert("Login error: " + err.message);
      }
    }
  };

  const handleGoogleLogin = async () => {
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      const user = result.user;
      alert("Google login successful");
      navigate(from);
    } catch (err) {
      alert("Google login failed: " + err.message);
    }
  };

  const handleFacebookLogin = async () => {
    try {
      const result = await signInWithPopup(auth, new FacebookAuthProvider());
      const user = result.user;
      alert("Facebook login successful");
      navigate(from);
    } catch (err) {
      alert("Facebook login failed: " + err.message);
    }
  };

  const handleResendEmail = async () => {
    const user = auth.currentUser;
    if (user && !user.emailVerified) {
      await sendEmailVerification(user);
      alert("Verification email resent.");
    } else {
      alert("You're already verified or not logged in.");
    }
  };

  return (
    <main className="foxorox-page foxorox-login">
      <div className="login-container">
        <a className="foxorox-brand" href="/">
          <img src="/logo-foxorox.png" alt="" />
          Foxorox
        </a>
        <h2>{isRegistering ? "Register" : "Login"} to Foxorox</h2>

        <form onSubmit={(event) => {
          event.preventDefault();
          handleAuth();
        }}>
          <label htmlFor="foxorox-email">Email address</label>
          <input
            id="foxorox-email"
            autoComplete="email"
            required
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <label htmlFor="foxorox-password">Password</label>
          <input
            id="foxorox-password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            required
            type="password"
            placeholder="Password (min. 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {isRegistering && (
            <>
              <label htmlFor="foxorox-repeat-password">Repeat password</label>
              <input
                id="foxorox-repeat-password"
                autoComplete="new-password"
                required
                type="password"
                placeholder="Repeat password"
                value={repeatPassword}
                onChange={(e) => setRepeatPassword(e.target.value)}
              />
            </>
          )}

          <button type="submit">
            {isRegistering ? "📝 Register" : "🔓 Login"}
          </button>

        </form>

        {resendAvailable && !isRegistering && (
          <div style={{ marginTop: "10px" }}>
            <button onClick={handleResendEmail}>
              📩 Resend verification email
            </button>
          </div>
        )}

        <div style={{ margin: "15px 0" }}>
          <button className="google-btn" onClick={handleGoogleLogin}>
            🔐 Sign in with Google
          </button>
        </div>

        <div style={{ margin: "15px 0" }}>
          <button className="google-btn" onClick={handleFacebookLogin}>
            🔵 Sign in with Facebook
          </button>
        </div>

        <div style={{ color: "#aaa", fontSize: "0.9em" }}>
          {isRegistering ? "Already have an account?" : "Don't have an account?"}{" "}
          <button
            onClick={() => {
              setIsRegistering(!isRegistering);
              setResendAvailable(false);
            }}
            className="foxorox-text-button"
          >
            {isRegistering ? "Login here" : "Register here"}
          </button>
        </div>
      </div>
    </main>
  );
}

export default Login;
