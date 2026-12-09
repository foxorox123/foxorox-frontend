import React, { useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";

const backend = "https://foxorox-backend.onrender.com";

export default function AccountMenu({ user, plans }) {
  const [subscriptions, setSubscriptions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [message, setMessage] = useState("");

  async function billing(path, body) {
    const headers = { Authorization: `Bearer ${await user.getIdToken()}` };
    const options = { headers, cache: "no-store" };
    if (body) {
      headers["Content-Type"] = "application/json";
      options.method = "POST";
      options.body = JSON.stringify(body);
    }
    const response = await fetch(`${backend}/account/${path}`, options);
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Subscription management is unavailable. Please try again.");
    return result;
  }

  async function loadSubscriptions() {
    setLoading(true);
    setMessage("");
    try {
      const result = await billing("subscriptions");
      setSubscriptions(result.subscriptions);
    } catch (failure) {
      setMessage(failure.message);
    } finally {
      setLoading(false);
    }
  }

  async function openCancellation(id) {
    setBusyAction(id);
    setMessage("");
    try {
      const { url } = await billing("cancel-subscription", { subscriptionId: id });
      window.location.assign(url);
    } catch (failure) {
      setMessage(failure.message);
      setBusyAction("");
    }
  }

  async function changePassword() {
    setBusyAction("password");
    setMessage("");
    try {
      await sendPasswordResetEmail(auth, user.email);
      setMessage("Check your email for the link to change your password.");
    } catch {
      setMessage("Could not send the password reset link. Please try again.");
    } finally {
      setBusyAction("");
    }
  }

  const usesPassword = user.providerData.some(({ providerId }) => providerId === "password");

  return (
    <details className="foxorox-profile" onToggle={(event) => {
      if (event.currentTarget.open && subscriptions === null && !loading) void loadSubscriptions();
    }}>
      <summary aria-label="Account and subscriptions" title="Account and subscriptions">👤</summary>
      <div className="foxorox-profile-panel">
        <h2>Your account</h2>
        <dl>
          {user.displayName && <><dt>Name</dt><dd>{user.displayName}</dd></>}
          <dt>Email</dt><dd>{user.email}</dd>
          <dt>Active plans</dt><dd>{plans}</dd>
        </dl>
        {usesPassword ? (
          <button type="button" className="logout-btn" disabled={Boolean(busyAction)} onClick={changePassword}>Change password by email</button>
        ) : <p>Manage your password with your sign-in provider.</p>}
        <h3>Subscriptions</h3>
        {loading && <p role="status">Loading subscriptions…</p>}
        {subscriptions?.length === 0 && <p>No subscriptions to manage.</p>}
        {subscriptions?.map(({ id, name, cancellationScheduled }) => (
          <div className="foxorox-profile-subscription" key={id}>
            <strong>{name}</strong>
            {cancellationScheduled ? <span>Cancellation scheduled</span> : (
              <button type="button" className="logout-btn" disabled={Boolean(busyAction)} onClick={() => openCancellation(id)}>
                {busyAction === id ? "Opening Stripe…" : "Cancel subscription in Stripe"}
              </button>
            )}
          </div>
        ))}
        {!loading && subscriptions === null && <button type="button" className="logout-btn" onClick={loadSubscriptions}>Retry subscription lookup</button>}
        {message && <p role="status">{message}</p>}
      </div>
    </details>
  );
}
