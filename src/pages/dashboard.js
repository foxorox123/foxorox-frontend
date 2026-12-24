import React, { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import BrowserAnalyzer, { analyzerUrl } from "./BrowserAnalyzer";
import ChatPanelFirebase from "./ChatPanelFirebase";
import AccountMenu from "./AccountMenu";
import { useBlogReports } from "./TipsNextMonth";
import "./Dashboard.css";

function Dashboard({ user, logout }) {
  const { hash } = useLocation();
  const downloadSection = useRef(null);
  const [subscriptionType, setSubscriptionType] = useState("");
  const [subscriptionStatus, setSubscriptionStatus] = useState("Checking subscription…");
  const [canRetrySubscription, setCanRetrySubscription] = useState(false);
  const [subscriptionAttempt, setSubscriptionAttempt] = useState(0);
  const [activePlansText, setActivePlansText] = useState("Checking active plans…");
  const [canUseDiamond, setCanUseDiamond] = useState(false);
  const [canUseAmber, setCanUseAmber] = useState(false);
  const [canUseStandard, setCanUseStandard] = useState(true);
  const [canUpgradeToPremium, setCanUpgradeToPremium] = useState(false);

  useEffect(() => {
    if (!analyzerUrl) return;
    setCanUpgradeToPremium(false);
    setCanUseDiamond(false);
    setCanUseAmber(false);
    setCanUseStandard(true);
    if (!user?.emailVerified) {
      setActivePlansText("Verify your email to see your plans.");
      return;
    }

    const controller = new AbortController();
    setActivePlansText("Checking active plans…");
    const loadActivePlans = async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch(`${analyzerUrl}/my-plans`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Plan lookup failed.");
        const { plans, diamond, amber, standard } = await response.json();
        if (!controller.signal.aborted) {
          setCanUseDiamond(diamond === true);
          setCanUseAmber(amber === true);
          setCanUseStandard(standard !== false);
          setActivePlansText(plans.length ? plans.join(", ") : "No active plans");
          setCanUpgradeToPremium(
            plans.includes("Basic 3-Day") && !diamond &&
            !plans.some((plan) => plan.startsWith("Premium ") || plan.startsWith("Global "))
          );
        }
      } catch {
        if (!controller.signal.aborted) setActivePlansText("Could not check active plans.");
      }
    };
    void loadActivePlans();
    return () => controller.abort();
  }, [user, subscriptionAttempt]);

  const { reports: blogReports, failed: blogFailed } = useBlogReports();

  const getDeviceId = () => {
    let id = localStorage.getItem("device_id");
    if (!id) {
      id = Math.random().toString(36).substring(2) + Date.now().toString(36);
      localStorage.setItem("device_id", id);
    }
    return id;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getDeviceId()).then(() => {
      alert("DEVICE ID copied to clipboard!");
    });
  };

  useEffect(() => {
    const tickerScript = document.createElement("script");
    tickerScript.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js";
    tickerScript.async = true;
    tickerScript.innerHTML = JSON.stringify({
      symbols: [
        { proName: "OANDA:SPX500USD", title: "S&P 500 Futures" },
        { proName: "OANDA:NAS100USD", title: "Nasdaq 100 Futures" },
        { proName: "EUREX:FDAX1!", title: "DAX Futures" },
        { proName: "GPW:FW20M2025", title: "WIG20 Futures" },
        { proName: "BET:BSE", title: "BUX Index" },
        { proName: "TVC:NI225", title: "Nikkei 225" },
      ],
      colorTheme: "dark",
      isTransparent: false,
      displayMode: "adaptive",
      locale: "en",
    });

    const tickerContainer = document.getElementById("ticker-tape");
    if (tickerContainer) tickerContainer.innerHTML = "";
    tickerContainer.appendChild(tickerScript);
  }, []);

  useEffect(() => {
    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-market-overview.js";
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: "dark",
      dateRange: "12M",
      showChart: true,
      locale: "en",
      width: "100%",
      height: "600",
      isTransparent: false,
      showSymbolLogo: true,
      tabs: [
        {
          title: "America",
          symbols: [
            { s: "NASDAQ:NDX", d: "NASDAQ 100" },
            { s: "OANDA:SPX500USD", d: "S&P 500" },
            { s: "DJ:DJI", d: "Dow Jones" },
          ],
        },
        {
          title: "Europe",
          symbols: [
            { s: "XETR:DAX", d: "DAX 40" },
            { s: "EURONEXT:PX1", d: "CAC 40" },
            { s: "LSE:UKX", d: "FTSE 100" },
          ],
        },
        {
          title: "EMEA",
          symbols: [
            { s: "GPW:WIG20", d: "WIG20" },
            { s: "TADAWUL:TASI", d: "Tadawul All Share" },
            { s: "MOEX:IMOEX", d: "MOEX Russia" },
          ],
        },
        {
          title: "Asia",
          symbols: [
            { s: "TVC:NI225", d: "Nikkei 225" },
            { s: "TVC:HSI", d: "Hang Seng" },
            { s: "SSE:000001", d: "Shanghai Composite" },
          ],
        },
      ],
    });

    const container = document.getElementById("tradingview-widget");
    if (container) container.innerHTML = "";
    container.appendChild(script);
  }, []);

  useEffect(() => {
    if (analyzerUrl) return;
    setCanRetrySubscription(false);
    if (!user?.emailVerified) {
      setSubscriptionType("");
      setSubscriptionStatus("Verify your email to check your subscription.");
      return;
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setSubscriptionStatus("Subscription check timed out.");
      setCanRetrySubscription(true);
    }, 25000);
    setSubscriptionType("");
    setSubscriptionStatus("Checking subscription…");

    const checkSubscription = async () => {
      try {
        const deviceId = getDeviceId();
        const res = await fetch(
          "https://foxorox-backend.onrender.com/check-subscription",
          {
            method: "POST",
            signal: controller.signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: user.email, device_id: deviceId }),
          }
        );

        if (controller.signal.aborted) return;
        if (res.status === 403) {
          setSubscriptionStatus("This browser is not the device registered to your plan.");
          return;
        }
        if (!res.ok) throw new Error(`Subscription check returned ${res.status}`);

        const data = await res.json();
        if (controller.signal.aborted) return;
        if (typeof data?.active !== "boolean") throw new Error("Missing subscription status");
        if (data.active) {
          const planMap = {
            basic_three_day: "Basic 3-Day",
            basic_monthly: "Basic Monthly",
            basic_yearly: "Basic Yearly",
            global_monthly: "Global Monthly",
            global_yearly: "Global Yearly",
            forex_monthly: "Forex Monthly",
          };
          const plan = planMap[data.plan];
          setSubscriptionType(plan || "");
          setSubscriptionStatus(plan || "Active subscription. Contact support to identify your plan.");
        } else {
          setSubscriptionStatus("No active subscription found.");
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Subscription check failed:", err);
        setSubscriptionStatus("Could not connect to the subscription service.");
        setCanRetrySubscription(true);
      } finally {
        window.clearTimeout(timeout);
      }
    };

    checkSubscription();
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [user, subscriptionAttempt]);

  useEffect(() => {
    if (hash === "#download" && subscriptionType && downloadSection.current) {
      downloadSection.current.scrollIntoView({ block: "start" });
      downloadSection.current.focus({ preventScroll: true });
    }
  }, [hash, subscriptionType]);

  return (
    <div className="dashboard-container foxorox-page">
      <div id="ticker-tape" style={{ marginBottom: "20px" }}></div>

      <header className="dashboard-header">
        <div className="left">
          <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <img
              src="/logo-foxorox.png"
              alt="Foxorox Icon"
              style={{ height: "55px" }}
            />
            Foxorox Dashboard
          </h1>
        </div>
        <div className="right">
          <div className="foxorox-account">
            <strong>{user.email}</strong>
            <div role="status">{analyzerUrl ? `Active plans: ${activePlansText}` : `Subscription: ${subscriptionStatus}`}</div>
            {analyzerUrl && activePlansText === "Could not check active plans." && (
              <button type="button" className="logout-btn" onClick={() => setSubscriptionAttempt((attempt) => attempt + 1)}>
                Retry plan check
              </button>
            )}
            {canRetrySubscription && (
              <button
                type="button"
                className="logout-btn"
                onClick={() => setSubscriptionAttempt((attempt) => attempt + 1)}
              >
                Try again
              </button>
            )}
          </div>
          <AccountMenu user={user} plans={analyzerUrl ? activePlansText : subscriptionStatus} />
          <button onClick={logout} className="logout-btn">
            Sign out
          </button>
        </div>
      </header>

      {analyzerUrl && (
        <BrowserAnalyzer user={user} focusOnOpen={hash === "#analyze"} canUpgradeToPremium={canUpgradeToPremium} canUseDiamond={canUseDiamond} canUseAmber={canUseAmber} canUseStandard={canUseStandard} />
      )}

      {!analyzerUrl && subscriptionType && (
        <section
          id="download"
          className="download-section"
          ref={downloadSection}
          tabIndex={-1}
          aria-labelledby="download-heading"
        >
          <h2 id="download-heading">Download Foxorox</h2>
          <p
            style={{
              textAlign: "center",
              marginBottom: "15px",
              fontWeight: "bold",
              color: "white",
            }}
          >
            Please download your version of Foxorox.<br />
            Please copy your DEVICE ID during login to AI program.<br />
            Please remember your DEVICE ID number and rewrite it in your
            passwords.
          </p>

          {subscriptionType.includes("Basic") ? (
            <a
              href={`https://foxorox-backend.onrender.com/download/basic?email=${encodeURIComponent(
                user.email
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="download-btn"
            >
              📥 Download Basic Version
            </a>
          ) : subscriptionType.includes("Global") ? (
            <a
              href={`https://foxorox-backend.onrender.com/download/premium?email=${encodeURIComponent(
                user.email
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="download-btn"
            >
              📥 Download Premium Version
            </a>
          ) : subscriptionType.includes("Forex") ? (
            // ➕ Forex download
            <a
              href={`https://foxorox-backend.onrender.com/download/forex?email=${encodeURIComponent(
                user.email
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="download-btn"
            >
              📥 Download Forex Version
            </a>
          ) : null}

          {/* ▶ DEVICE ID & Copy Button */}
          <div
            className="download-btn foxorox-device"
          >
            DEVICE ID: {getDeviceId()}
          </div>

          <button
            onClick={handleCopy}
            className="download-btn foxorox-copy"
          >
            📋 Copy DEVICE ID
          </button>
        </section>
      )}
      <main className="dashboard-content">
        <div className="foxorox-dashboard-markets">
          <section className="market-overview">
            <h2>🌍 Market Overview – Global Indexes</h2>
            <div id="tradingview-widget" />
          </section>

          <div className="ai-tips-wrapper">
            {[
              { sentiment: "Bullish", heading: "📗 Bullish model outlook" },
              { sentiment: "Bearish", heading: "📕 Bearish model outlook" },
            ].map(({ sentiment, heading }) => {
              const reports = blogReports?.filter((report) => report.sentiment === sentiment).slice(0, 3);
              return (
                <section key={sentiment} className="ai-tips">
                  <h2>{heading}</h2>
                  {blogFailed && <p role="status">Could not load reports. <a href="/blog/index.html">Open the Foxorox blog</a>.</p>}
                  {!blogFailed && !reports && <p role="status">Loading the latest blog reports…</p>}
                  {reports?.length === 0 && <p>No recent reports with a clear {sentiment.toLowerCase()} outlook.</p>}
                  {!!reports?.length && (
                    <ul>
                      {reports.map(({ date, path, title, summary }) => (
                        <li key={path}>
                          <a href={path}>{title}</a>
                          {summary && <p>{summary}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </div>

        <ChatPanelFirebase user={user} />
      </main>

    </div>
  );
}

export default Dashboard;
