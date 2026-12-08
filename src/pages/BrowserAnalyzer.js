import React, { useEffect, useRef, useState } from "react";
import "./BrowserAnalyzer.css";

export const analyzerUrl = process.env.REACT_APP_ANALYZER_URL?.replace(/\/$/, "");
const symbols = ["AAPL", "ADBE", "AMD", "AMZN", "AVGO", "COST", "GOOGL", "HCA", "JPM", "META", "MSFT", "NFLX", "NVDA", "TSLA", "XOM"];

function CloseChart({ points }) {
  const canvas = useRef(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element.getContext("2d");
    const values = points.map((point) => point.close);
    const low = Math.min(...values);
    const range = Math.max(...values) - low || 1;
    const width = element.width;
    const height = element.height;
    context.clearRect(0, 0, width, height);
    context.strokeStyle = "#f58220";
    context.lineWidth = 3;
    context.beginPath();
    values.forEach((value, index) => {
      const x = 8 + (width - 16) * index / (values.length - 1);
      const y = height - 8 - (height - 16) * (value - low) / range;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    context.stroke();
  }, [points]);

  return (
    <figure>
      <canvas ref={canvas} width={760} height={240} role="img" aria-label="Daily closing-price chart" />
      <figcaption>Daily closes · {points[0].date} to {points[points.length - 1].date}</figcaption>
    </figure>
  );
}

export default function BrowserAnalyzer({ user, focusOnOpen }) {
  const section = useRef(null);
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (focusOnOpen) {
      section.current.scrollIntoView({ block: "start" });
      section.current.focus({ preventScroll: true });
    }
  }, [focusOnOpen]);

  const runAnalysis = async (event) => {
    event.preventDefault();
    if (request.current) return;
    const fields = new FormData(event.currentTarget);
    const controller = new AbortController();
    request.current = controller;
    setResults(null);
    setError("");
    setBusy(true);
    const timeout = window.setTimeout(() => controller.abort(), 90000);

    try {
      const token = await user.getIdToken();
      const response = await fetch(`${analyzerUrl}/analyze`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          symbol: fields.get("symbol"),
          direction: fields.get("direction"),
          threshold: Number(fields.get("threshold")),
          iterations: Number(fields.get("iterations")),
          depth: Number(fields.get("depth")),
          learning_rate: Number(fields.get("learning_rate")),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Analysis unavailable. Try again.");
      setResults(result);
    } catch (failure) {
      setError(controller.signal.aborted ? "Analysis timed out. Try again." : failure.message);
    } finally {
      window.clearTimeout(timeout);
      request.current = null;
      setBusy(false);
    }
  };

  const probability = (value) => value == null ? "Insufficient examples" : `${value.toFixed(2)}%`;

  return (
    <section ref={section} id="analyze" tabIndex={-1} className="foxorox-analyzer" aria-labelledby="analyzer-heading">
      <h2 id="analyzer-heading">Foxorox Basic Analyzer</h2>
      <form onSubmit={runAnalysis}>
        <label>Stock<select name="symbol">{symbols.map((symbol) => <option key={symbol}>{symbol}</option>)}</select></label>
        <label>Candle direction<select name="direction"><option value="bullish">Bullish</option><option value="bearish">Bearish</option></select></label>
        <label>Opening gap threshold (%)<input name="threshold" type="number" min="0.01" max="30" step="0.01" defaultValue="1" required /></label>
        <details>
          <summary>Model settings</summary>
          <div className="foxorox-analyzer-options">
            <label>Iterations<input name="iterations" type="number" min="10" max="300" defaultValue="100" required /></label>
            <label>Depth<input name="depth" type="number" min="2" max="8" defaultValue="6" required /></label>
            <label>Learning rate<input name="learning_rate" type="number" min="0.001" max="0.5" step="0.001" defaultValue="0.08" required /></label>
          </div>
        </details>
        <button className="logout-btn" disabled={busy}>{busy ? "Running analysis…" : "Run analysis"}</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {results && (
        <div role="status">
          <h3>{results.symbol} · {results.asOf}</h3>
          <dl>
            <div><dt>Last close</dt><dd>${results.lastClose.toFixed(2)}</dd></div>
            <div><dt>Opening gap above {results.threshold}%</dt><dd>{probability(results.gapProbability)}</dd></div>
            <div><dt>Next candle: {results.direction}</dt><dd>{probability(results.candleProbability)}</dd></div>
          </dl>
          <CloseChart points={results.chart} />
        </div>
      )}
    </section>
  );
}
