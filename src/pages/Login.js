import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  GoogleAuthProvider,
  FacebookAuthProvider,
  TwitterAuthProvider,
} from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate, useLocation } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showEmail, setShowEmail] = useState(false);
  const [resendAvailable, setResendAvailable] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const signIn = async (authenticate, verifyEmail = false) => {
    setBusy(true);
    setMessage("");
    setResendAvailable(false);
    try {
      const { user } = await authenticate();
      if (verifyEmail && !user.emailVerified) {
        setMessage("Verify your email address to continue.");
        setResendAvailable(true);
        return;
      }
      navigate(from);
    } catch (error) {
      if (error.code === "auth/invalid-credential") {
        setMessage("We could not verify those login details. If you originally used Google or Facebook, choose the same sign-in method.");
      } else if (error.code === "auth/account-exists-with-different-credential") {
        setMessage("This email is already linked to a different sign-in method. Use the method you originally chose.");
      } else if (error.code !== "auth/popup-closed-by-user") {
        setMessage("We could not sign you in. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resendVerification = async () => {
    try {
      await sendEmailVerification(auth.currentUser);
      setMessage("Verification email resent.");
    } catch {
      setMessage("Could not send the verification email. Please try again.");
    }
  };

  return (
    <main className="foxorox-page foxorox-login">
      <div className="login-container">
        <a className="foxorox-brand" href="/">
          <img src="/logo-foxorox.png" alt="" />
          Foxorox
        </a>
        <h2>Login to Foxorox</h2>

        <div style={{ margin: "15px 0" }}>
          <button type="button" className="google-btn" disabled={busy} onClick={() => signIn(() => signInWithPopup(auth, new GoogleAuthProvider()))}>
            Sign in with Google
          </button>
        </div>
        <div style={{ margin: "15px 0" }}>
          <button type="button" className="google-btn" disabled={busy} onClick={() => signIn(() => signInWithPopup(auth, new FacebookAuthProvider()))}>
            Sign in with Facebook
          </button>
        </div>
        {process.env.REACT_APP_ENABLE_X_LOGIN === "true" && (
          <div style={{ margin: "15px 0" }}>
            <button type="button" className="google-btn" disabled={busy} onClick={() => signIn(() => signInWithPopup(auth, new TwitterAuthProvider()))}>
              Sign in with X
            </button>
          </div>
        )}

        <button type="button" className="foxorox-text-button" aria-expanded={showEmail} aria-controls="existing-email-login" onClick={() => {
          setShowEmail(!showEmail);
          setMessage("");
          setResendAvailable(false);
        }}>
          {showEmail ? "Hide email sign-in" : "Existing account? Sign in with email"}
        </button>

        {showEmail && (
          <form id="existing-email-login" onSubmit={(event) => {
            event.preventDefault();
            void signIn(() => signInWithEmailAndPassword(auth, email.trim(), password), true);
          }}>
            <label htmlFor="foxorox-email">Email address</label>
            <input id="foxorox-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <label htmlFor="foxorox-password">Password</label>
            <input id="foxorox-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <button type="submit" disabled={busy}>Sign in with email</button>
            {resendAvailable && <button type="button" onClick={resendVerification}>Resend verification email</button>}
          </form>
        )}
        {message && <p role="status">{message}</p>}
      </div>
    </main>
  );
}

export default Login;
