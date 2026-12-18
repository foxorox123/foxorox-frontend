import React, { useEffect, useRef, useState } from "react";

function directionLabel(direction) {
  if (direction === "bullish" || direction === "long") return "Bullish";
  if (direction === "bearish" || direction === "short") return "Bearish";
  return "Neutral";
}

export default function DiamondAnalyzer({user, analyzerUrl, Chart}) {
  const request = useRef(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({});
  const [error, setError] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const selected = status.picks?.find(row => row.symbol === selectedSymbol) || status.picks?.[0];
  const [ticker, setTicker] = useState("");
  const [trend, setTrend] = useState(null);
  const [trendError, setTrendError] = useState("");
  const [trendBusy, setTrendBusy] = useState(false);
  async function checkTrend(event) {
    event.preventDefault();
    setTrendBusy(true); setTrend(null); setTrendError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch(analyzerUrl+"/diamond-trend", {method:"POST",
        headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body: JSON.stringify({symbol:ticker.trim()})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Trend unavailable.");
      setTrend(data);
    } catch (e) {setTrendError(e.message);}
    finally {setTrendBusy(false);}
  }
  useEffect(() => () => request.current?.abort(), []);
  async function run() {
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(""); setStatus({}); setSelectedSymbol(null);
    try {
      const token = await user.getIdToken();
      const response = await fetch(analyzerUrl+"/diamond-scan", {method:"POST",
        headers:{Authorization:"Bearer "+token}, signal:controller.signal});
      if (!response.ok) {
        const problem = await response.json().catch(()=>({}));
        throw new Error(problem.detail || "Diamond scan unavailable.");
      }
      const reader = response.body.getReader(), decoder = new TextDecoder();
      let pending = "", complete = false;
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        pending += decoder.decode(value,{stream:true});
        const lines = pending.split("\n"); pending = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line);
          if (event.scanError) throw new Error(event.scanError);
          if (event.complete) complete = true;
          if (!event.heartbeat) setStatus(old=>({...old,...event}));
        }
      }
      if (!complete) throw new Error("Scan interrupted. Please retry.");
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message);
    } finally { if (request.current === controller) setBusy(false); }
  }
  return <div>
    <h3 style={{color:"#a7e5ef"}}>Foxorox Diamond · S&amp;P 500</h3>
    <p>Trend-following model: the index determines the direction; individual stocks must pass a 21-session trend test. Forecast horizon: from the next session’s open to the sixth session’s close.</p>
    <button className="logout-btn" disabled={busy} onClick={run}>{busy?"Scanning S&P 500…":"Run Diamond scan"}</button>
    {busy && <button className="logout-btn" onClick={()=>request.current?.abort()}>Stop waiting</button>}
    {error && <p role="alert">{error}</p>}
    {status.market && <p>Data through {status.asOf} · Market: <strong className={`foxorox-direction-${directionLabel(status.market.direction).toLowerCase()}`}>{directionLabel(status.market.direction)}</strong> · Weighted slope: {status.market.slope.toFixed(3)}% / session</p>}
    {status.total && <p role="status">{status.processed || 0} / {status.total} stocks evaluated · {status.failed || 0} unavailable</p>}
    {status.complete && <>
      <p>{status.eligible} eligible stocks · Top {status.picks.length} ranked by model score.</p>
      {!status.picks.length ? <p>No qualifying stocks for this scan.</p> :
      <div className="foxorox-analyzer-table"><table><caption>Six-session directional forecasts</caption>
        <thead><tr><th>Company</th><th>Ticker</th><th>Direction</th><th>Model score</th><th>Trend / day</th><th>Kendall τ</th><th>p-value</th></tr></thead>
        <tbody>{status.picks.map(row=><tr key={row.symbol}><th scope="row"><button type="button" aria-pressed={selected?.symbol === row.symbol} onClick={()=>setSelectedSymbol(row.symbol)}>{row.company}</button></th><td>{row.symbol}</td><td className={`foxorox-direction-${directionLabel(row.direction || status.market?.direction).toLowerCase()}`}>{directionLabel(row.direction || status.market?.direction)}</td><td>{row.probability}%</td><td>{row.slope.toFixed(3)}%</td><td>{row.tau.toFixed(3)}</td><td>{row.p.toPrecision(3)}</td></tr>)}</tbody>
      </table></div>}
    </>}
    {selected && <div className="foxorox-diamond-chart">
      <h3>{selected.company} ({selected.symbol}) · {status.asOf}</h3>
      <label>Chart
        <select value={selected.symbol} onChange={event=>setSelectedSymbol(event.target.value)}>
          {status.picks.map(row=><option key={row.symbol} value={row.symbol}>{row.company} ({row.symbol})</option>)}
        </select>
      </label>
      {selected.chart?.length ? <Chart points={selected.chart} /> : <p>Run a new Diamond scan to load daily candlestick data.</p>}
    </div>}
    <h3>Monitor stock trend</h3>
    <form onSubmit={checkTrend}>
      <label>S&amp;P 500 ticker<input value={ticker} maxLength={12} required onChange={e=>setTicker(e.target.value.toUpperCase())} placeholder="AAPL" /></label>
      <button className="logout-btn" disabled={trendBusy}>{trendBusy ? "Checking…" : "Check 21-session trend"}</button>
    </form>
    {trendError && <p role="alert">{trendError}</p>}
    {trend && <p role="status">{trend.symbol} · {trend.asOf} · {trend.slope > 0 ? "Rising" : trend.slope < 0 ? "Falling" : "Flat"} · slope {trend.slope.toFixed(3)}% / session · Kendall τ {trend.tau.toFixed(3)} · p {trend.p.toPrecision(3)}</p>}
    <p>Model scores are not calibrated guarantees of returns. No orders are placed automatically. Re-scan on subsequent completed sessions to monitor trend strength.</p>
  </div>;
}
