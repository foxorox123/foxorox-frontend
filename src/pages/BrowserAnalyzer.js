import React, { useEffect, useMemo, useRef, useState } from "react";
import "./BrowserAnalyzer.css";

export const analyzerUrl = process.env.REACT_APP_ANALYZER_URL?.replace(/\/$/, "");
const indexNames = {
  sp500: "S&P 500",
  nasdaq100: "Nasdaq 100",
  dax40: "DAX 40",
  wig20: "WIG20",
  cac40: "CAC 40",
  ftse100: "FTSE 100",
  nikkei225: "Nikkei 225",
};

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
      const x = 8 + (width - 16) * index / Math.max(1, values.length - 1);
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
  const [rows, setRows] = useState([]);
  const [candleSort, setCandleSort] = useState("none");
  const sortedRows = useMemo(() => {
    if (candleSort === "none") return rows;
    return [...rows].sort((first, second) => {
      const a = first.candleProbability;
      const b = second.candleProbability;
      if (!Number.isFinite(a)) return Number.isFinite(b) ? 1 : 0;
      if (!Number.isFinite(b)) return -1;
      return candleSort === "descending" ? b - a : a - b;
    });
  }, [rows, candleSort]);
  const [total, setTotal] = useState(0);
  const [scannedIndex, setScannedIndex] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [upgradeError, setUpgradeError] = useState("");
  const [upgrading, setUpgrading] = useState(false);

  const upgradePlan = async () => {
    setUpgrading(true);
    setUpgradeError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${analyzerUrl}/upgrade-plan`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not open Stripe.");
      window.location.assign(result.url);
    } catch (failure) {
      setUpgradeError(failure.message);
      setUpgrading(false);
    }
  };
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
    setRows([]);
    setTotal(0);
    setScannedIndex(indexNames[fields.get("index")]);
    setSelectedSymbol(null);
    setError("");
    setBusy(true);


    try {
      const token = await user.getIdToken();
      const response = await fetch(`${analyzerUrl}/analyze-index`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          index: fields.get("index"),
          direction: fields.get("direction"),
          threshold: Number(fields.get("threshold")),
          iterations: Number(fields.get("iterations")),
          depth: Number(fields.get("depth")),
          learning_rate: Number(fields.get("learning_rate")),
        }),
      });
      if (!response.ok) {
        const { detail } = await response.json();
        throw new Error(typeof detail === "string" ? detail : "Index scan unavailable. Try again.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";
      let complete = false;
      try {
        while (!complete) {
          const { value, done } = await reader.read();
          if (done) throw new Error("The scan was interrupted. Results received so far are shown below.");
          pending += decoder.decode(value, { stream: true });
          const lines = pending.split("\n");
          pending = lines.pop();
          const received = [];
          for (const line of lines) {
            const item = JSON.parse(line);
            if (item.scanError) throw new Error(item.scanError);
            if (item.heartbeat) continue;
            if (item.complete) complete = true;
            else if (item.total) setTotal(item.total);
            else received.push(item);
          }
          if (received.length) setRows((previous) => [...previous, ...received]);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
    } catch (failure) {
      setError(controller.signal.aborted ? "Scan stopped. Results received so far are shown below." : failure.message);
    } finally {
      request.current = null;
      setBusy(false);
    }
  };

  const probability = (value) => value == null ? "—" : `${value.toFixed(2)}%`;
  const selected = rows.find((row) => row.symbol === selectedSymbol) ?? rows.find((row) => row.chart?.length);

  const downloadCsv = () => {
    const cells = [["Company", "Symbol", "Gap %", "Candle direction", "Candle %", "Status"]];
    for (const row of sortedRows) {
      cells.push([row.company, row.symbol, row.gapProbability ?? "", row.direction ?? "",
        row.candleProbability ?? "", row.error ?? ""]);
    }
    const csv = cells.map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `foxorox-${scannedIndex.toLowerCase().replaceAll(" ", "-")}.csv`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section ref={section} id="analyze" tabIndex={-1} className="foxorox-analyzer" aria-labelledby="analyzer-heading">
      <h2 id="analyzer-heading">Foxorox Analyzer</h2>
      {process.env.REACT_APP_ENABLE_PREMIUM_UPGRADE === "true" && (
        <div>
          <button type="button" className="logout-btn" disabled={upgrading} onClick={upgradePlan}>
            {upgrading ? "Opening Stripe…" : "Upgrade to Premium 3-Day · $10 every 3 days"}
          </button>
          {upgradeError && <p role="alert">{upgradeError}</p>}
        </div>
      )}
      <form onSubmit={runAnalysis}>
        <label>Index
          <select name="index" disabled={busy}>
            <optgroup label="Basic &amp; Premium">
              <option value="sp500">{indexNames.sp500}</option>
              <option value="nasdaq100">{indexNames.nasdaq100}</option>
            </optgroup>
            <optgroup label="Premium">
              {["dax40", "wig20", "cac40", "ftse100", "nikkei225"].map((index) => (
                <option key={index} value={index}>{indexNames[index]}</option>
              ))}
            </optgroup>
          </select>
        </label>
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
        <button className="logout-btn" disabled={busy}>{busy ? "Scanning index…" : "Analyze all from index"}</button>
        {busy && <button className="logout-btn" type="button" onClick={() => request.current?.abort()}>Stop scan</button>}
      </form>
      {error && <p role="alert">{error}</p>}
      {(busy || total > 0) && (
        <p role="status">{total ? `${scannedIndex} · ${rows.length} of ${total} stocks processed` : "Loading index constituents…"}</p>
      )}
      {rows.length > 0 && (
        <>
          <button type="button" className="logout-btn" onClick={downloadCsv}>Download CSV</button>
          <div className="foxorox-analyzer-table">
            <table>
              <caption>{scannedIndex} results</caption>
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Ticker</th>
                  <th scope="col">Gap probability</th>
                  <th scope="col">Candle direction</th>
                  <th scope="col" aria-sort={candleSort}>
                    <button
                      type="button"
                      onClick={() => setCandleSort((order) => order === "descending" ? "ascending" : "descending")}
                    >
                      Candle probability <span aria-hidden="true">{candleSort === "ascending" ? "↑" : candleSort === "descending" ? "↓" : "↕"}</span>
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => (
                  <tr key={row.symbol}>
                    <th scope="row">{row.chart?.length
                      ? <button type="button" aria-pressed={selected?.symbol === row.symbol} onClick={() => setSelectedSymbol(row.symbol)}>{row.company}</button>
                      : row.company}
                    </th>
                    <td>{row.symbol}</td>
                    {row.error ? <td colSpan={3}>{row.error}</td> : <>
                      <td>{probability(row.gapProbability)}</td>
                      <td>{row.candleProbability == null ? "—" : row.candleProbability > 50
                        ? row.direction : row.candleProbability < 50 ? `Unlikely ${row.direction}` : "Even odds"}</td>
                      <td>{probability(row.candleProbability)}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected?.chart?.length > 0 && <>
            <h3>{selected.company} ({selected.symbol}) · {selected.asOf}</h3>
            <CloseChart points={selected.chart} />
          </>}
        </>
      )}
    </section>
  );
}
