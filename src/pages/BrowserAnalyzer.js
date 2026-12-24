import React, { useEffect, useMemo, useRef, useState } from "react";
import "./BrowserAnalyzer.css";
import DiamondAnalyzer from "./DiamondAnalyzer";
import AmberAnalyzer from "./AmberAnalyzer";

export const analyzerUrl = process.env.REACT_APP_ANALYZER_URL?.replace(/\/$/, "");
const indexNames = {
  sp500: "S&P 500",
  nasdaq100: "Nasdaq 100",
  dax40: "DAX 40",
  wig20: "WIG20",
  cac40: "CAC 40",
  ftse100: "FTSE 100",
  nikkei225: "Nikkei 225",
  forex: "Forex Majors",
};

const movingAverages = [
  { key: "sma5", label: "SMA 5", color: "#e9972e" },
  { key: "sma21", label: "SMA 21", color: "#619cf7" },
];

function CandleChart({ points }) {
  const canvas = useRef(null);
  const hasCandles = points.every((point) => [point.open, point.high, point.low, point.close].every(Number.isFinite));

  useEffect(() => {
    if (!hasCandles) return;
    const element = canvas.current;
    const context = element.getContext("2d");
    if (!context) return;

    const draw = () => {
      const width = Math.max(1, element.clientWidth);
      const height = 260;
      const pixelRatio = window.devicePixelRatio || 1;
      element.width = Math.round(width * pixelRatio);
      element.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      const values = points.flatMap((point) => [point.low, point.high, point.sma5, point.sma21]).filter(Number.isFinite);
      const low = Math.min(...values);
      const high = Math.max(...values);
      const padding = (high - low || Math.abs(high) || 1) * 0.06;
      const bottom = height - 14;
      const labelWidth = Math.min(66, width / 4);
      const plotWidth = Math.max(1, width - labelWidth - 8);
      const spacing = plotWidth / points.length;
      const x = (index) => 4 + spacing * (index + 0.5);
      const y = (price) => bottom - (bottom - 14) * (price - low + padding) / (high - low + 2 * padding);
      const priceLabel = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });

      context.font = "11px sans-serif";
      context.textBaseline = "middle";
      const style = window.getComputedStyle(element);
      for (let tick = 0; tick <= 4; tick += 1) {
        const value = low - padding + (high - low + 2 * padding) * tick / 4;
        const level = y(value);
        context.strokeStyle = style.getPropertyValue("--fox-border").trim() || "#696969";
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(4, level);
        context.lineTo(4 + plotWidth, level);
        context.stroke();
        context.fillStyle = style.getPropertyValue("--fox-text").trim() || "#cccccc";
        context.fillText(priceLabel.format(value), plotWidth + 8, level, labelWidth - 4);
      }

      const bodyWidth = Math.min(10, Math.max(0.75, spacing * 0.68));
      points.forEach((point, index) => {
        context.fillStyle = point.close >= point.open ? "#199a70" : "#df525b";
        context.strokeStyle = context.fillStyle;
        context.lineWidth = Math.min(1, bodyWidth);
        context.beginPath();
        context.moveTo(x(index), y(point.high));
        context.lineTo(x(index), y(point.low));
        context.stroke();
        const open = y(point.open);
        const close = y(point.close);
        context.fillRect(x(index) - bodyWidth / 2, Math.min(open, close), bodyWidth, Math.max(1, Math.abs(open - close)));
      });

      for (const { key, color } of movingAverages) {
        context.strokeStyle = color;
        context.lineWidth = 1.6;
        context.beginPath();
        let drawing = false;
        points.forEach((point, index) => {
          if (!Number.isFinite(point[key])) {
            drawing = false;
            return;
          }
          if (drawing) context.lineTo(x(index), y(point[key]));
          else context.moveTo(x(index), y(point[key]));
          drawing = true;
        });
        context.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasCandles, points]);

  if (!hasCandles) return <p>Run the scan again to load daily candlestick data.</p>;

  return (
    <figure>
      <canvas className="foxorox-candle-chart" ref={canvas} role="img" aria-label="Daily candlesticks with 5- and 21-session moving averages" />
      <figcaption>
        Daily candlesticks · {points[0].date} to {points[points.length - 1].date}
        <span className="foxorox-chart-legend">
          {movingAverages.map(({ key, label, color }) => (
            <span key={key}><i aria-hidden="true" style={{ backgroundColor: color }} />{label}</span>
          ))}
        </span>
      </figcaption>
    </figure>
  );
}

export default function BrowserAnalyzer({ user, focusOnOpen, canUpgradeToPremium, canUseDiamond, canUseAmber=false, canUseStandard=true }) {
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
  const [strategy, setStrategy] = useState("standard");
  const mode = strategy === "amber" && canUseAmber ? "amber" : strategy === "diamond" && canUseDiamond ? "diamond" : canUseStandard ? "standard" : canUseAmber ? "amber" : canUseDiamond ? "diamond" : "standard";
  const diamondEnabled = mode === "diamond";
  const amberEnabled = mode === "amber";
  const strategyEnabled = diamondEnabled || amberEnabled;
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
  const ftseScan = scannedIndex === indexNames.ftse100;
  const analyzed = ftseScan ? rows.filter((row) => !row.error).length : 0;
  const missing = ftseScan ? rows.filter((row) => row.missingData).length : 0;
  const failed = rows.length - analyzed - missing;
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
      <p>Model estimates describe conditional market scenarios, not personalized investment advice. Percentage scores are not calibrated probabilities unless explicitly documented.</p>
      {canUpgradeToPremium && process.env.REACT_APP_ENABLE_PREMIUM_UPGRADE === "true" && (
        <div>
          <button type="button" className="logout-btn" disabled={upgrading} onClick={upgradePlan}>
            {upgrading ? "Opening Stripe…" : "Upgrade to Premium 3-Day"}
          </button>
          {upgradeError && <p role="alert">{upgradeError}</p>}
        </div>
      )}
      {(canUseDiamond || canUseAmber) && <div style={{display:"flex",gap:10,flexWrap:"wrap",marginBottom:16}}>
        {canUseStandard && <button className="logout-btn" disabled={busy} aria-pressed={mode==="standard"} onClick={()=>setStrategy("standard")}>Standard</button>}
        {canUseDiamond && <button className="logout-btn" disabled={busy} aria-pressed={diamondEnabled} onClick={()=>setStrategy("diamond")}>💎 Diamond</button>}
        {canUseAmber && <button className="logout-btn" disabled={busy} aria-pressed={amberEnabled} onClick={()=>setStrategy("amber")} style={{border:"2px solid #ffc66c"}}>🟠 Amber Aggressive</button>}
      </div>}
      <form onSubmit={strategyEnabled ? (event) => event.preventDefault() : runAnalysis} className={strategyEnabled ? "foxorox-standard-disabled" : undefined}>
        <fieldset className="foxorox-standard-fields" disabled={strategyEnabled}>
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
            <optgroup label="Forex Monthly">
              <option value="forex">{indexNames.forex}</option>
            </optgroup>
          </select>
        </label>
        <label>Candle direction<select name="direction"><option value="bullish">Bullish</option><option value="bearish">Bearish</option></select></label>
        <label>Opening gap threshold (%)<input name="threshold" type="number" min="0.01" max="30" step="0.01" defaultValue="1" required /></label>
        <details>
          <summary tabIndex={strategyEnabled ? -1 : undefined} aria-disabled={strategyEnabled} onClick={strategyEnabled ? event => event.preventDefault() : undefined}>Model settings</summary>
          <div className="foxorox-analyzer-options">
            <label>Iterations<input name="iterations" type="number" min="10" max="300" defaultValue="100" required /></label>
            <label>Depth<input name="depth" type="number" min="2" max="8" defaultValue="6" required /></label>
            <label>Learning rate<input name="learning_rate" type="number" min="0.001" max="0.5" step="0.001" defaultValue="0.08" required /></label>
          </div>
        </details>
        <button className="logout-btn" disabled={busy}>{busy ? "Scanning index…" : "Analyze all from index"}</button>
        {busy && <button className="logout-btn" type="button" onClick={() => request.current?.abort()}>Stop scan</button>}
        </fieldset>
      </form>
      {amberEnabled ? <AmberAnalyzer user={user} analyzerUrl={analyzerUrl} Chart={CandleChart} /> : diamondEnabled ? <DiamondAnalyzer user={user} analyzerUrl={analyzerUrl} Chart={CandleChart} /> : <>
      {error && <p role="alert">{error}</p>}
      {(busy || total > 0) && (
        <p role="status">{total && ftseScan ? (
          <>{scannedIndex} · {total} constituents · {analyzed} analyzed · {missing} missing data
            {failed > 0 && ` · ${failed} failed`}
            {rows.length < total && ` · ${total - rows.length} remaining`}
          </>
        ) : total ? `${scannedIndex} · ${rows.length} of ${total} ${scannedIndex === indexNames.forex ? "pairs" : "stocks"} processed` : "Loading index constituents…"}</p>
      )}
      {rows.length > 0 && (
        <>
          <button type="button" className="logout-btn" onClick={downloadCsv}>Download CSV</button>
          <div className="foxorox-analyzer-table">
            <table>
              <caption>{scannedIndex} results</caption>
              <thead>
                <tr>
                  <th scope="col">{scannedIndex === indexNames.forex ? "Currency pair" : "Company"}</th>
                  <th scope="col">Ticker</th>
                  <th scope="col">Opening-gap estimate</th>
                  <th scope="col">Candle direction</th>
                  <th scope="col" aria-sort={candleSort}>
                    <button
                      type="button"
                      onClick={() => setCandleSort((order) => order === "descending" ? "ascending" : "descending")}
                    >
                      Directional model estimate <span aria-hidden="true">{candleSort === "ascending" ? "↑" : candleSort === "descending" ? "↓" : "↕"}</span>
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
                        ? row.direction : row.candleProbability < 50 ? `Below midpoint: ${row.direction}` : "Model midpoint"}</td>
                      <td>{probability(row.candleProbability)}</td>
                    </>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected?.chart?.length > 0 && <>
            <h3>{selected.company} ({selected.symbol}) · {selected.asOf}{selected.isPartial ? " · Session in progress" : ""}</h3>
            <CandleChart points={selected.chart} />
          </>}
        </>
      )}
      </>}
    </section>
  );
}

