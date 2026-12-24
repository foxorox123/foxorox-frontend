import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import ScreenshotPreview from "../components/ScreenshotPreview";
import TradingViewTicker from "../components/TradingViewTicker";
import { useBlogReports } from "./TipsNextMonth";

const newThreeDayPrices = process.env.REACT_APP_ENABLE_NEW_THREE_DAY_PRICES === "true";
const basicThreeDayAmount = newThreeDayPrices ? 8 : 3;
const trialUrl = "https://drive.google.com/uc?export=download&id=1j0pbE44xMXp-ZKJ9_7NxZbQwOPbRIhYb";


/** =========================
 *  Box z walutami (TradingView) — dopasowanie wysokości do planów
 *  ========================= */
function CurrencyBox({ heightPx = 360 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !heightPx) return;

    containerRef.current.innerHTML = "";

    const widgetHost = document.createElement("div");
    widgetHost.className = "tradingview-widget-container__widget";
    containerRef.current.appendChild(widgetHost);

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
      height: String(heightPx),
      isTransparent: false,
      showSymbolLogo: true,
      tabs: [
        {
          title: "Forex",
          symbols: [
            { s: "FX:EURUSD", d: "EUR/USD" },
            { s: "FX:GBPUSD", d: "GBP/USD" },
            { s: "FX:USDJPY", d: "USD/JPY" },
            { s: "FX:AUDUSD", d: "AUD/USD" },
            { s: "FX:USDCAD", d: "USD/CAD" }
          ]
        }
      ]
    });

    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) containerRef.current.innerHTML = "";
    };
  }, [heightPx]);

  return (
    <div
      className="tradingview-widget-container"
      ref={containerRef}
      style={{
        width: "100%",
        background: "#1e1e1e",
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: "0 8px 28px rgba(0,0,0,0.35)",
        minHeight: heightPx
      }}
    />
  );
}

function FeaturedReports() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  const [hovered, setHovered] = useState(false);
  const { reports, failed } = useBlogReports();
  const featuredReports = reports?.slice(0, 4) || [];
  const count = featuredReports.length;
  const report = featuredReports[index];
  const genericTitle = report && /AI Report\s*[–—-]\s*\d{4}-\d{2}-\d{2}/i.test(report.title);

  useEffect(() => {
    if (!playing || hovered || count < 2) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % count), 5500);
    return () => window.clearTimeout(timer);
  }, [count, hovered, index, playing]);

  const move = (offset) => {
    if (count < 2) return;
    setPlaying(false);
    setIndex((current) => (current + offset + count) % count);
  };

  return (
    <section
      className="foxorox-featured"
      aria-label="Featured blog reports"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setPlaying(false);
      }}
    >
      <div className="foxorox-featured-header">
        <h2>From the Foxorox blog</h2>
        {count > 0 && <span aria-hidden="true">{index + 1} / {count}</span>}
      </div>
      {report ? (
        <div className="foxorox-featured-slide" aria-live={playing ? "off" : "polite"}>
          <a key={report.path} href={report.path} className="foxorox-featured-article">
            {report.image && <img src={report.image} alt="" decoding="async" />}
            <div className="foxorox-featured-copy">
              <h3>{genericTitle && report.summary ? report.summary : report.title}</h3>
              <p><time dateTime={report.date}>{report.date}</time></p>
              {!genericTitle && report.summary && <p>{report.summary}</p>}
            </div>
          </a>
        </div>
      ) : (
        <div className="foxorox-featured-copy" role="status">
          {failed
            ? <>Could not load the latest reports. <a href="/blog/index.html">Open the blog</a>.</>
            : "Loading the latest blog reports…"}
        </div>
      )}
      {count > 1 && (
        <div className="foxorox-featured-controls">
          <button type="button" aria-label="Previous report" onClick={() => move(-1)}>‹</button>
          <button type="button" className="foxorox-featured-toggle" onClick={() => setPlaying((current) => !current)}>
            {playing ? "Pause" : "Play"}
          </button>
          <button type="button" aria-label="Next report" onClick={() => move(1)}>›</button>
        </div>
      )}
    </section>
  );
}

function PlansPage({ user, logout, subscribe }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [amberBillingReady,setAmberBillingReady]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    fetch("https://foxorox-backend.onrender.com/amber-billing-status",{signal:c.signal,cache:"no-store"})
      .then(r=>r.ok?r.json():null).then(x=>{if(!c.signal.aborted)setAmberBillingReady(x?.ready===true&&x?.livemode===true&&x.unit_amount===79900&&x.currency==="usd"&&x.interval==="month");}).catch(()=>{});
    if(window.location.hash==="#amber")document.getElementById("amber")?.scrollIntoView();
    return ()=>c.abort();
  },[]);

  const handleSubscribe = async (plan) => {
    if (!user || !user.email) {
      localStorage.setItem("selectedPlan", plan);
      navigate("/login");
    } else {
      setLoading(true);
      try {
        await subscribe(plan);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="foxorox-page foxorox-plans">
      <TradingViewTicker />
      <nav className="foxorox-social-dock" aria-label="Foxorox social media">
        <a className="foxorox-social-instagram" href="https://www.instagram.com/foxorox_analysys/" target="_blank" rel="noopener noreferrer" aria-label="Foxorox on Instagram (opens in a new tab)" title="Instagram">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
        </a>
        <a className="foxorox-social-x" href="https://x.com/FoxoroxAI" target="_blank" rel="noopener noreferrer" aria-label="Foxorox on X (opens in a new tab)" title="X">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.585-6.64 7.585H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933ZM17.61 20.644h2.039L6.488 3.24H4.3L17.61 20.644Z" />
          </svg>
        </a>
      </nav>

      <div className="foxorox-shell">
        <nav className="foxorox-nav" aria-label="Main navigation">
          <a href="/" className="foxorox-brand" style={{fontSize:"1.5rem",gap:"14px"}}>
            <img src="/logo-foxorox.png" alt="" style={{width:60,height:60}} />
            Foxorox
          </a>
          <div className="foxorox-actions">
            <a className="foxorox-button" href="#diamond" style={{background:"#a7e5ef",color:"#101820"}}>Diamond</a>
            <a className="foxorox-button" href="#amber" style={{background:"#ffc66c",color:"#1e1608"}}>Amber Aggressive</a>
            <a className="foxorox-button" href="/blog/index.html">Blog</a>
            {user ? (
              <>
                <button onClick={() => navigate("/dashboard")}>Dashboard</button>
                <button className="foxorox-secondary" onClick={logout}>Sign out</button>
              </>
            ) : (
              <button onClick={() => navigate("/login")}>Sign in</button>
            )}
          </div>
        </nav>

        <header className="foxorox-hero">
          <div className="foxorox-hero-copy">
            <h1 style={{fontSize:"clamp(2rem, 5vw, 3.9rem)",maxWidth:"18ch",lineHeight:1.1}}>Mathematical &amp; Statistical Market Analysis</h1>
            <p>Explore financial time series, machine learning, market-state estimates, opening-gap estimates and probabilistic trend scenarios for stocks, indices and currency rates.</p>
            <p style={{fontSize:"0.95rem"}}>Foxorox provides general mathematical and statistical market research, not personalized investment advice. Model estimates are uncertain; percentage scores are not calibrated event probabilities unless calibration is explicitly documented. Forecasts and hypothetical simulations are not realized investment returns. <a href="/about">Our research approach</a>.</p>
            <div className="foxorox-actions">
              <a className="foxorox-button" href="#plans">Compare plans</a>
              <button className="foxorox-secondary" onClick={() => navigate("/features")}>Explore features</button>
              <a href="/tips-next-month">Latest market outlook</a>
            </div>
          </div>
          <FeaturedReports />
        </header>

        <h2 id="plans" className="foxorox-section-title">Choose your research plan</h2>
        <p>Every plan uses proprietary mathematical and statistical techniques for financial time-series analysis. The plans differ in market coverage, forecast horizons and analytical scope.</p>

        {loading && (
          <div style={{ color: "white", fontWeight: "bold", marginTop: "20px" }}>
            Redirecting to payment... Please wait.
          </div>
        )}

        <div className="foxorox-plan-grid">
            <div className="plan-card">
              <h2>Basic 3-Day</h2>
              <ul>
                <li>Nasdaq-100 and S&amp;P 500 access</li>
                <li>Statistical time-series analysis and machine-learning directional forecasts</li>
                <li>Next-candle model forecasts and opening-gap estimates</li>
                <li>Daily candlestick charts with short- and medium-term trend references in your browser</li>
                <li>Renews automatically every 3 days for ${basicThreeDayAmount} USD until canceled</li>
              </ul>
              <button onClick={() => handleSubscribe("basic_three_day")}>
                Subscribe — ${basicThreeDayAmount} USD every 3 days
              </button>
            </div>

          <div className="plan-card">
            <h2>💹 Foxorox Forex Monthly</h2>
            <ul>
              <li>Major & popular FX pairs</li>
              <li>Live rates + embedded charts</li>
              <li>Currency-rate time-series modeling and statistical estimation of directional changes</li>
              <li>Opening-gap model estimates</li>
              <li>Interactive charts</li>
              <li>{newThreeDayPrices ? "Daily forecasts for seven major currency pairs in your browser" : "60 minutes interval"}</li>
              <li>Cancel anytime</li>
              <li>Charged monthly</li>
            </ul>
            <button onClick={() => handleSubscribe("forex_monthly")}>
              Subscribe to Foxorox Forex Monthly – $8.99
            </button>
            {!newThreeDayPrices && <button className="google-btn" onClick={() => window.open(trialUrl, "_blank", "noopener,noreferrer")}>
              Try Foxorox Forex – 7 days (FREE)
            </button>}

          </div>

          {newThreeDayPrices && <div className="plan-card">
            <h2>Premium 3-Day</h2>
            <ul>
              <li>Nasdaq-100, S&amp;P 500, DAX 40, WIG20, CAC 40, FTSE 100 and Nikkei 225</li>
              <li>Multi-market statistical analysis, machine learning and comparative directional model scoring</li>
              <li>Next-candle model forecasts and opening-gap estimates in your browser</li>
              <li>Renews automatically every 3 days for $13 USD until canceled</li>
            </ul>
            <button onClick={() => handleSubscribe("premium_three_day")}>
              Subscribe — $13 USD every 3 days
            </button>
          </div>}

          <div className="plan-card">
            <h2>🟢 Basic Monthly</h2>
            <ul>
              <li>NASDAQ100 & S&P 500 – monthly access</li>
              <li>Statistical time-series analysis and machine-learning estimates of next-candle direction</li>
              <li>Includes all stocks from Nasdaq100 and S&P 500</li>
              <li>Ranks instruments by directional model score</li>
              <li>Configurable model settings</li>
              <li>Interactive charts</li>
              <li>You can resign at any time</li>
              <li>Charged monthly</li>
            </ul>
            <button onClick={() => handleSubscribe("basic_monthly")}>
              Subscribe to Basic Monthly – $79.99
            </button>
          </div>

          <div className="plan-card">
            <h2>🔵 Basic Yearly</h2>
            <ul>
              <li>NASDAQ100 & S&P 500 – yearly access</li>
              <li>Statistical time-series analysis and machine-learning estimates of next-candle direction</li>
              <li>Includes all stocks from Nasdaq100 and S&P 500</li>
              <li>Ranks instruments by directional model score</li>
              <li>Configurable model settings</li>
              <li>Interactive charts</li>
              <li>You can resign at any time</li>
              <li>Charged once per year</li>
            </ul>
            <button onClick={() => handleSubscribe("basic_yearly")}>
              Subscribe to Basic Yearly – $799.00
            </button>
          </div>

          <div className="plan-card">
            <h2>🔴 Global Yearly</h2>
            <ul>
              <li>Global index scans and comparative market-state analysis in your browser</li>
              <li>
                Includes Nasdaq100, S&P500, NIKKEI225, CAC40, DAX40, FTSE100, WIG20
              </li>
              <li>Daily candlestick charts with short- and medium-term trend references</li>
              <li>Statistical time-series analysis and machine-learning estimates of next-candle direction</li>
              <li>Includes all stocks from Nasdaq100 and S&P 500</li>
              <li>Ranks instruments by directional model score</li>
              <li>Configurable model settings</li>
              <li>Interactive charts</li>
              <li>You can resign at any time</li>
              <li>Charged yearly</li>
            </ul>
            <button onClick={() => handleSubscribe("global_yearly")}>
              Subscribe to Global Yearly – $1290.00
            </button>
          </div>

          <div className="plan-card">
            <h2>🟠 Global Monthly</h2>
            <ul>
              <li>Global index scans and comparative market-state analysis in your browser</li>
              <li>
                Includes Nasdaq100, S&P500, NIKKEI225, CAC40, DAX40, FTSE100, WIG20
              </li>
              <li>Daily candlestick charts with short- and medium-term trend references</li>
              <li>Statistical time-series analysis and machine-learning estimates of next-candle direction</li>
              <li>Includes all stocks from Nasdaq100 and S&P 500</li>
              <li>Ranks instruments by directional model score</li>
              <li>Configurable model settings</li>
              <li>Interactive charts</li>
              <li>You can resign at any time</li>
              <li>Charged monthly</li>
            </ul>
            <button onClick={() => handleSubscribe("global_monthly")}>
              Subscribe to Global Monthly – $129.00
            </button>
          </div>

          <div className="plan-card" id="amber" style={{border:"2px solid #ffc66c",scrollMarginTop:20}}>
            <h2 style={{color:"#ffc66c"}}>🟠 Foxorox Amber Aggressive</h2>
            <p><strong>$799 USD / month</strong></p>
            <p>Independent multi-session quantitative research model for S&amp;P 500, NASDAQ-100 and WIG20.</p>
            <ul>
              <li>Multi-horizon statistical direction estimates, volatility assessment and expected-value ranking across 1–6 sessions</li>
              <li>Up to six qualifying scenarios, quantitative reference weights and a 3% closing-price threshold for portfolio analysis</li>
              <li>Charts, evaluation-horizon estimates and portfolio threshold monitor; no automatic orders</li>
              <li>Aggressive exposure can lead to substantial losses; the stop is not a guaranteed loss limit</li>
              <li>NASDAQ-100 is a new market adaptation, not independently backtested; WIG20 uses the Premium stock universe and, when needed, an equal-weight basket proxy; not independently backtested</li>
              <li>Available independently of Diamond; renews monthly until canceled</li>
            </ul>
            <button disabled={loading||!amberBillingReady} onClick={()=>handleSubscribe("amber_monthly")}>{amberBillingReady?"Subscribe to Amber Aggressive — $799/month":"Checking Amber checkout…"}</button>
            <p><a href="/features#amber">Explore the Amber research model</a></p>
          </div>

          <div className="plan-card" id="diamond" style={{border:"2px solid #a7e5ef",scrollMarginTop:20}}>
            <h2 style={{color:"#a7e5ef"}}>💎 Foxorox Diamond</h2>
            <p><strong>$1,000 USD / month</strong></p>
            <p>Machine-learning research model for multi-session directional tendencies in the S&amp;P 500.</p>
            <ul>
              <li>Statistical estimation of prevailing index trends and changes in market state</li>
              <li>Trend robustness and statistical significance assessment for individual stocks</li>
              <li>Proprietary machine-learning forecasts of six-session directional tendencies, with up to six qualifying stocks ranked by model score</li>
              <li>Bullish or bearish model scenario based on market trend; repeated scans estimate trend strength</li>
              <li>Includes Global browser analysis; no automated trading or guaranteed returns</li>
              <li>Renews monthly until canceled</li>
            </ul>
            <button disabled={loading} onClick={() => handleSubscribe("diamond_monthly")}>Subscribe to Diamond — $1,000/month</button>
          </div>
        </div>

        <section className="foxorox-market">
          <h2>Forex market overview</h2>
          <CurrencyBox />
        </section>

        <section className="foxorox-screenshots">
          <h2>Foxorox AI Screenshots</h2>
          <div className="foxorox-gallery">
            <ScreenshotPreview
              src="/screen1.png"
              alt="Foxorox desktop application, screenshot 1"
              label="Foxorox screenshot 1"
              width={1920}
              height={966}
              loading="lazy"
            />
            <ScreenshotPreview
              src="/screen2.png"
              alt="Foxorox desktop application, screenshot 2"
              label="Foxorox screenshot 2"
              width={1920}
              height={966}
              loading="lazy"
            />
            <ScreenshotPreview
              src="/screen3.png"
              alt="Foxorox desktop application, screenshot 3"
              label="Foxorox screenshot 3"
              width={1920}
              height={966}
              loading="lazy"
            />
          </div>
        </section>

        <section
          style={{
            maxWidth: 1000,
            margin: "60px auto 0",
            padding: "0 30px",
            color: "#fff"
          }}
        >
          <h2 style={{ textAlign: "center", marginBottom: 30 }}>FAQ</h2>

          <div style={{ marginBottom: 24 }}>
            <h3>What is Foxorox?</h3>
            <p style={{ color: "#ccc", lineHeight: 1.7 }}>
              Foxorox is a mathematical and statistical research platform operated by Aerga Sp. z o.o. It models financial time series and market tendencies.
            </p>
          </div>

          <div style={{ marginBottom: 24 }}>
            <h3>How do the statistical models work?</h3>
            <p style={{ color: "#ccc", lineHeight: 1.7 }}>
              The platform uses historical and recent market observations to estimate market states, directional tendencies and opening-gap scenarios using statistical methods and machine learning. Estimates depend on the data, model assumptions and forecast horizon.
            </p>
          </div>

          <div style={{ marginBottom: 24 }}>
            <h3>Which markets does Foxorox cover?</h3>
            <p style={{ color: "#ccc", lineHeight: 1.7 }}>
              Foxorox covers markets such as NASDAQ, S&amp;P 500, DAX, selected global
              indices and currency rates.
            </p>
          </div>

          <div style={{ marginBottom: 24 }}>
            <h3>Who is Foxorox for?</h3>
            <p style={{ color: "#ccc", lineHeight: 1.7 }}>
              Foxorox is designed for researchers, market observers and users interested in quantitative analysis. The research does not assess an individual’s suitability, circumstances or investment objectives.
            </p>
          </div>

          <div style={{ marginBottom: 24 }}>
            <h4>Research publications and validation</h4>
            <p style={{ color: "#ccc", lineHeight: 1.7 }}>
              Read our <a href="/blog/index.html" style={{ color: "#f58220" }}>research blog</a> and <a href="/forecast-performance" style={{ color: "#f58220" }}>historical forecast comparisons</a>. A model forecast is distinct from a subsequent market observation. Past observations and backtests do not establish future accuracy or returns.
            </p>
          </div>
        </section>

      </div>
      <Footer />
    </div>
  );
}

export default PlansPage;