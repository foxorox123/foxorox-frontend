import React, { useEffect, useState } from "react";
import "./App.css";
import seoRoutes from "./seo-routes.json";
import { signOut, onIdTokenChanged } from "firebase/auth";
import { auth } from "./firebase";
import { Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";

import Tips from "./pages/Tips";
import Login from "./pages/Login";
import PlansPage from "./pages/PlansPage";
import Dashboard from "./pages/dashboard"; // upewnij się, że plik ma dokładnie taką nazwę
import DownloadsBasic from "./pages/DownloadsBasic";
import DownloadsPremium from "./pages/DownloadsPremium";
import About from "./pages/About";
import Contact from "./pages/Contact";
import FAQ from "./pages/FAQ";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import Processing from "./pages/Processing";
import ExploreFeatures from "./pages/ExploreFeatures";
import TipsNextMonth from "./pages/TipsNextMonth";
import NotFound from "./pages/NotFound";
import DownloadsForex from "./pages/DownloadsForex"; // ← tylko raz

function App() {
  const [user, setUser] = useState(undefined);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = seoRoutes[pathname];
    const setMeta = (key, value, attr = "name") => {
      let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) { tag = document.createElement("meta"); tag.setAttribute(attr, key); document.head.appendChild(tag); }
      tag.content = value;
    };
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!seo) {
      canonical?.remove();
      setMeta("robots", "noindex, follow");
      document.title = "Foxorox";
      return;
    }
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = `https://foxorox.com${pathname}`;
    document.title = seo[0];
    setMeta("description", seo[1]);
    setMeta("og:url", canonical.href, "property");
    setMeta("og:title", seo[0], "property");
    setMeta("og:description", seo[1], "property");
    setMeta("twitter:title", seo[0]);
    setMeta("twitter:description", seo[1]);
    document.head.querySelector('meta[name="robots"]')?.remove();
  }, [pathname]);

  useEffect(() => {
    const unsubscribe = onIdTokenChanged(auth, (usr) => {
      setUser(usr);

      const postPaymentPlan =
        localStorage.getItem("postPaymentPlan") ||
        sessionStorage.getItem("postPaymentPlan");
      const postPaymentEmail =
        localStorage.getItem("postPaymentEmail") ||
        sessionStorage.getItem("postPaymentEmail");
      const sessionId =
        localStorage.getItem("session_id") ||
        sessionStorage.getItem("session_id");

      if (
        usr &&
        usr.emailVerified &&
        postPaymentPlan &&
        postPaymentEmail === usr.email &&
        sessionId
      ) {
        navigate(`/processing?session_id=${encodeURIComponent(sessionId)}`);
        return;
      }

      const selectedPlan = localStorage.getItem("selectedPlan");
      if (
        usr &&
        usr.emailVerified &&
        selectedPlan &&
        !postPaymentPlan &&
        location.pathname === "/"
      ) {
        const confirmPlan = window.confirm(selectedPlan === "amber_monthly" ? "Continue with Foxorox Amber Aggressive — USD 799 per month?" : selectedPlan === "diamond_monthly" ? "Continue with Foxorox Diamond — USD 1,000 per month?" : `Continue with plan: ${selectedPlan}?`);
        if (confirmPlan) {
          localStorage.removeItem("selectedPlan");
          subscribeToStripe(selectedPlan, usr.email);
        } else {
          localStorage.removeItem("selectedPlan");
        }
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const subscribeToStripe = async (plan, email) => {
    const diamond = plan === "diamond_monthly";
    const amber = plan === "amber_monthly";
    const verifiedCheckout = diamond || amber;
    let token;
    if (verifiedCheckout) {
      try { token = await auth.currentUser.getIdToken(); }
      catch { alert("Please sign in again."); return; }
    }
    return fetch("https://foxorox-backend.onrender.com/" + (amber ? "amber-checkout" : diamond ? "diamond-checkout" : "create-checkout-session"), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(verifiedCheckout ? {Authorization: `Bearer ${token}`} : {}) },
      body: JSON.stringify({
        plan,
        email,
        pricingVersion: process.env.REACT_APP_ENABLE_NEW_THREE_DAY_PRICES === "true" ? "three-day-v2" : undefined,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.url) {
          localStorage.setItem("postPaymentPlan", plan);
          localStorage.setItem("postPaymentEmail", email);
          localStorage.setItem("session_id", data.session_id);
          sessionStorage.setItem("postPaymentPlan", plan);
          sessionStorage.setItem("postPaymentEmail", email);
          sessionStorage.setItem("session_id", data.session_id);

          window.location.href = data.url;
        } else {
          alert(data.error || "Could not open Stripe Checkout.");
        }
      })
      .catch((err) => {
        alert("Server error during subscription.");
        console.error("Stripe error:", err);
      });
  };

  const logout = () => {
    signOut(auth).then(() => {
      setUser(null);
      navigate("/");
    });
  };

  if (user === undefined) {
    return <div style={{ color: "white" }}>Loading...</div>;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <PlansPage
            user={user?.emailVerified ? user : null}
            logout={logout}
            subscribe={(plan) => {
              if (!user?.emailVerified) {
                localStorage.setItem("selectedPlan", plan);
                navigate("/login");
              } else {
                return subscribeToStripe(plan, user.email);
              }
            }}
          />
        }
      />
      <Route path="/login" element={<Login onSuccess={() => navigate("/")} />} />
      <Route
        path="/dashboard"
        element={
          user?.emailVerified ? (
            <Dashboard user={user} logout={logout} />
          ) : (
            <Navigate to="/login" state={{ from: "/dashboard" }} />
          )
        }
      />
      <Route
        path="/downloads/basic"
        element={
          user?.emailVerified && !localStorage.getItem("postPaymentPlan") ? (
            <DownloadsBasic user={user} />
          ) : (
            <Navigate to="/processing" />
          )
        }
      />
      <Route
        path="/downloads/premium"
        element={
          user?.emailVerified && !localStorage.getItem("postPaymentPlan") ? (
            <DownloadsPremium user={user} />
          ) : (
            <Navigate to="/processing" />
          )
        }
      />
      <Route
        path="/downloads/forex"
        element={
          user?.emailVerified && !localStorage.getItem("postPaymentPlan") ? (
            <DownloadsForex user={user} />
          ) : (
            <Navigate to="/processing" />
          )
        }
      />
      <Route path="/processing" element={<Processing />} />
      <Route path="/tips" element={<Tips />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/features" element={<ExploreFeatures />} />
      <Route path="/tips-next-month" element={<TipsNextMonth />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
