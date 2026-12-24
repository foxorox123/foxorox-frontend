import React from "react";
import ScreenshotPreview from "../components/ScreenshotPreview";
import "./ExploreFeatures.css";

const features = [
  {
    icon: "◎",
    title: "Global market modeling",
    description: "Choose an index, then analyze one stock or scan all stocks in the index. Foxorox uses historical market data to estimate the likelihood of an opening gap above your chosen threshold.",
  },
  {
    icon: "↗",
    title: "Next-candle forecasts",
    description: "Foxorox estimates whether the next candle is more likely to close above or below its opening price. Compare that directional model estimate with the opening-gap estimate to see what each measures.",
  },
  {
    icon: "⌁",
    title: "Interactive historical charts",
    description: "Switch between line, candlestick and bar charts. Adjust the number of sessions and use the moving averages to see how recent prices compare with the broader trend.",
  },
  {
    icon: "▦",
    title: "Market heatmaps and movers",
    description: "Scan color-coded market moves to spot gainers and losers. Then open an individual instrument to examine its chart and put the move in context.",
  },
  {
    icon: "☷",
    title: "Analysis workspace",
    description: "Pick a market, choose a company and set the opening-gap threshold in one place. The desktop workspace puts the model estimates, comparison table and chart alongside each other.",
  },
  {
    icon: "◷",
    title: "Subscription plans",
    description: "Basic focuses on the Nasdaq-100 and S&P 500. Global adds international markets and comparative statistical market-state modeling. Forex is a separate plan focused on statistical analysis of currency-rate time series.",
  },
];

export default function ExploreFeatures() {
  return (
    <main className="foxorox-page foxorox-features">
      <div className="foxorox-shell">
        <nav className="foxorox-nav" aria-label="Page navigation">
          <a className="foxorox-brand" href="/">
            <img src="/logo-foxorox.png" alt="" />
            Foxorox
          </a>
          <a className="foxorox-button" href="/#plans">Compare plans</a>
        </nav>

        <header className="foxorox-features-intro">
          <div>
            <h1>Explore Foxorox Features</h1>
            <p>Foxorox provides general mathematical and statistical market research, not personalized investment advice. Model estimates are uncertain; percentage scores are not calibrated event probabilities unless calibration is explicitly documented. Forecasts and hypothetical simulations are not realized investment returns.</p>
            <a href="#analysis-tools">Explore the analysis tools ↓</a>
          </div>
          <figure>
            <ScreenshotPreview
              src="/screen1.png"
              alt="Foxorox desktop app with stock controls, market tables, and price and volume charts"
              label="Foxorox desktop workspace"
              width={1920}
              height={966}
            />
            <figcaption>Foxorox desktop workspace</figcaption>
          </figure>
        </header>

        <section id="analysis-tools" aria-labelledby="analysis-tools-heading">
          <h2 id="analysis-tools-heading">How each feature works</h2>
          <div className="foxorox-feature-grid">
            {features.map(({ icon, title, description }) => (
              <article className="foxorox-feature-card" key={title}>
                <span className="foxorox-feature-icon" aria-hidden="true">{icon}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="strategies" className="foxorox-features-workflow">
          <h2>Multi-session research models</h2>
          <div className="foxorox-feature-grid">
            <article id="diamond" className="foxorox-feature-card"><h3>💎 Diamond</h3><p>Trend-following S&amp;P 500 model, statistical stock trend confirmation and six-session directional ranking. The model accounts for conflicting directional evidence.</p><a className="foxorox-button" href="/#diamond">Diamond · $1,000/month</a></article>
            <article id="amber" className="foxorox-feature-card"><h3>🟠 Amber Aggressive</h3><p>Independent 1–6 session expected-value model for S&amp;P 500, NASDAQ-100 and WIG20. Quantitative reference weights, chart-based analysis and a 3% closing-price threshold for portfolio calculations. No automated execution and no guaranteed loss limit. Performance outside the S&amp;P 500 is not independently validated. WIG20 uses the Premium stock universe and an equal-weight constituent basket proxy when the official index feed is unavailable.</p><a className="foxorox-button" href="/#amber">Amber Aggressive · $799/month</a></article>
          </div>
        </section>
        <section className="foxorox-features-workflow" aria-labelledby="analysis-workflow-heading">
          <h2 id="analysis-workflow-heading">From market scan to chart</h2>
          <ol>
            <li><strong>Choose a market.</strong> Pick one instrument or scan an index.</li>
            <li><strong>Read both model estimates.</strong> Check the chance of an opening gap and the estimated direction of the next candle.</li>
            <li><strong>Check the chart.</strong> Review where the latest price sits relative to recent sessions and moving averages.</li>
          </ol>
          <div className="foxorox-actions">
            <a className="foxorox-button" href="/#plans">Compare plans</a>
            <a href="/tips-next-month">See recent Foxorox reports</a>
          </div>
        </section>
      </div>
    </main>
  );
}
