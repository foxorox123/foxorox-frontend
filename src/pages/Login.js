import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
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
  const [registering, setRegistering] = useState(false);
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
      if (verifyEmail) await user.getIdToken(true);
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

  const submitEmail = async (event) => {
    event.preventDefault();
    if (!registering) {
      await signIn(() => signInWithEmailAndPassword(auth, email.trim(), password), true);
      return;
    }
    setBusy(true);
    setMessage("");
    setResendAvailable(false);
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), password);
      setResendAvailable(true);
      await sendEmailVerification(user);
      setMessage("Check your inbox and confirm your email before signing in.");
      setRegistering(false);
      setPassword("");
    } catch (error) {
      setMessage(error.code === "auth/email-already-in-use"
        ? "This address already has an account. Sign in or reset your password."
        : "Could not complete registration or send the verification email. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    if (!email.trim()) {
      setMessage("Enter your email address first.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage("If this address has a password account, we’ll send a reset link.");
    } catch {
      setMessage("Could not request a password reset. Check the address and try again.");
    }
  };

  return (
    <main className="foxorox-page foxorox-login">
      <div className="login-container">
        <a className="foxorox-brand" href="/">
          <img src="/logo-foxorox.png" alt="" />
          Foxorox
        </a>
        <h2>{registering ? "Create your Foxorox account" : "Login to Foxorox"}</h2>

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
        <form onSubmit={submitEmail}>
          <label htmlFor="foxorox-email">Email address</label>
          <input id="foxorox-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="foxorox-password">Password</label>
          <input id="foxorox-password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 6 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} />
          <button type="submit" disabled={busy}>{registering ? "Create account" : "Sign in with email"}</button>
        </form>

        <button type="button" className="foxorox-text-button" disabled={busy} onClick={() => {
          setRegistering(!registering);
          setMessage("");
          setPassword("");
        }}>
          {registering ? "Back to sign in" : "Create an account with email"}
        </button>
        {!registering && <button type="button" className="foxorox-text-button" onClick={resetPassword}>Forgot password?</button>}
        {resendAvailable && <button type="button" className="foxorox-text-button" onClick={resendVerification}>Resend verification email</button>}
        {message && <p role="status">{message}</p>}
      </div>
    </main>
  );
}

export default Login;
