import React, { useEffect, useRef, useState } from "react";
import { signInWithCustomToken } from "firebase/auth";
import { useLocation, useNavigate } from "react-router-dom";
import { auth } from "../firebase";

const endpoint = "https://foxorox-backend.onrender.com/auth/x";
const storageKey = "foxorox-x-sign-in";
export const xSignInEnabled = process.env.REACT_APP_ENABLE_X_LOGIN === "true";

const base64url = (bytes) => btoa(String.fromCharCode(...bytes))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function request(path, body, user) {
  const headers = { "Content-Type": "application/json" };
  if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
  const response = await fetch(`${endpoint}/${path}`, {
    method: "POST", headers, body: JSON.stringify(body), cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "X sign-in could not be completed. Please try again.");
  return result;
}

export default function XSignIn({ user, returnTo = "/" }) {
  const mode = user ? "link" : "login";
  const location = useLocation();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const completedState = useRef("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const state = params.get("x_flow");
    const error = params.has("x_error");
    if (!state && !error) return;
    if (state && completedState.current === state) return;
    completedState.current = state;

    const finish = async () => {
      setBusy(true);
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        sessionStorage.removeItem(storageKey);
        if (error || !saved || saved.mode !== mode) throw new Error("X sign-in was canceled or could not be completed.");
        const result = await request("finish", { state, verifier: saved.verifier }, user);
        if (mode === "login") {
          await signInWithCustomToken(auth, result.token);
          navigate(saved.returnTo || "/", { replace: true });
        } else {
          setMessage("X is linked. You can now sign in with X.");
          navigate("/dashboard", { replace: true });
        }
      } catch (failure) {
        setMessage(failure.message);
        params.delete("x_flow");
        params.delete("x_error");
        navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
      } finally {
        setBusy(false);
      }
    };
    void finish();
  }, [location.pathname, location.search, mode, navigate, user]);

  const start = async () => {
    setBusy(true);
    setMessage("");
    try {
      const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
      const { url } = await request("start", { mode, browserProof: base64url(new Uint8Array(hash)) }, user);
      sessionStorage.setItem(storageKey, JSON.stringify({ verifier, mode, returnTo }));
      window.location.assign(url);
    } catch (failure) {
      setMessage(failure.message);
      setBusy(false);
    }
  };

  return (
    <div>
      <button type="button" className={user ? "logout-btn" : "google-btn"} disabled={busy} onClick={start}>
        {busy ? "Connecting to X…" : user ? "Link X account" : "Sign in with X"}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
