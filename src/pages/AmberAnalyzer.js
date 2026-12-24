import React,{useEffect,useRef,useState} from "react";
const names={sp500:"S&P 500",nasdaq100:"NASDAQ-100",wig20:"WIG20"};
const money=n=>Number.isFinite(n)?n.toFixed(2):"—";
export default function AmberAnalyzer({user,analyzerUrl,Chart}){
  const [index,setIndex]=useState("sp500"),[status,setStatus]=useState({}),[error,setError]=useState(""),[busy,setBusy]=useState(false),[symbol,setSymbol]=useState(null);
  const [holdings,setHoldings]=useState([]),[triggeredAt,setTriggeredAt]=useState(null),[monitor,setMonitor]=useState(null),[monitorBusy,setMonitorBusy]=useState(false),[monitorError,setMonitorError]=useState("");
  const request=useRef(null); const rows=[...(status.picks||[]),...(status.watchlist||[])]; const selected=rows.find(p=>p.symbol===symbol)||rows[0];
  const storageKey="foxorox-amber-portfolio-"+user.uid+"-"+index;
  useEffect(()=>{setStatus({});setSymbol(null);setMonitor(null);setError("");setMonitorError("");
    try{const saved=JSON.parse(localStorage.getItem(storageKey)||"[]");setHoldings(Array.isArray(saved)?saved:[]);setTriggeredAt(localStorage.getItem(storageKey+"-stop"))}catch{setHoldings([]);setTriggeredAt(null);}
  },[storageKey]);
  useEffect(()=>()=>request.current?.abort(),[]);
  const resetCycle=()=>{setTriggeredAt(null);try{localStorage.removeItem(storageKey+"-stop")}catch{}};
  const saveHoldings=next=>{setHoldings(next);setMonitor(null);try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{}};
  async function run(){
    if(request.current)return;
    const c=new AbortController();request.current=c;setBusy(true);setError("");setStatus({});setSymbol(null);
    try{
      const token=await user.getIdToken();
      const response=await fetch(analyzerUrl+"/amber-scan",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({index}),signal:c.signal});
      if(!response.ok){const x=await response.json().catch(()=>({}));throw Error(x.detail||"Amber scan unavailable.");}
      const reader=response.body.getReader(),decoder=new TextDecoder();let pending="",complete=false;
      for(;;){const {value,done}=await reader.read();if(done)break;pending+=decoder.decode(value,{stream:true});const lines=pending.split("\n");pending=lines.pop();
        for(const line of lines){if(!line.trim())continue;const e=JSON.parse(line);if(e.scanError)throw Error(e.scanError);if(e.complete)complete=true;if(!e.heartbeat)setStatus(old=>({...old,...e}));}}
      if(!complete)throw Error("Scan interrupted. Please retry.");
    }catch(e){if(!c.signal.aborted)setError(e.message);}finally{request.current=null;setBusy(false);}
  }
  async function checkPortfolio(e){
    e.preventDefault();setMonitorBusy(true);setMonitorError("");setMonitor(null);
    try{
      const token=await user.getIdToken();
      const positions=holdings.map(h=>({symbol:h.symbol,side:h.side,entryPrice:Number(h.entryPrice),weight:Number(h.weight),exitPrice:h.exitPrice===""?null:Number(h.exitPrice),costPercent:Number(h.costPercent)}));
      const response=await fetch(analyzerUrl+"/amber-monitor",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify({index,positions})});
      const data=await response.json();if(!response.ok)throw Error(typeof data.detail==="string"?data.detail:"Check portfolio inputs.");
      setMonitor(data);
      if(data.stopTriggered&&!triggeredAt){setTriggeredAt(data.asOf);try{localStorage.setItem(storageKey+"-stop",data.asOf)}catch{}}
    }catch(e){setMonitorError(e.message);}finally{setMonitorBusy(false);}
  }
  const setField=(i,key,value)=>saveHoldings(holdings.map((row,j)=>i===j?{...row,[key]:value}:row));
  return <div>
    <h3 style={{color:"#ffc66c"}}>🟠 Foxorox Amber Aggressive · {names[index]}</h3>
    <p>Quantitative research model: multi-horizon statistical direction estimates, trend and volatility analysis, expected value and quantitative reference weights. Up to six stocks, with 1–6 session evaluation horizons.</p>
    <p><strong>Portfolio risk rule:</strong> if the combined portfolio return at a completed session close reaches −3% of starting cycle capital, the portfolio calculation records a threshold breach; in hypothetical simulations the next open is the evaluation reference. No individual stop, no Expected Shortfall, and no automated orders. Gaps can produce greater losses.</p>
    <label>Market <select disabled={busy||monitorBusy} value={index} onChange={e=>setIndex(e.target.value)}>{Object.entries(names).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
    {index!=="sp500"&&<p>New market adaptation: S&P 500 historical validation does not establish performance in this market. WIG20 uses the shared Premium stock universe and PLN liquidity thresholds; when the official index feed is unavailable, the market trend uses an equal-weight constituent basket proxy.</p>}
    <button className="logout-btn" disabled={busy} onClick={run}>{busy?"Scanning…":"Run Amber Aggressive scan"}</button>
    {busy&&<button className="logout-btn" onClick={()=>request.current?.abort()}>Stop waiting</button>}
    {error&&<p role="alert">{error}</p>}
    {status.asOf&&<p>Data through {status.asOf} · {status.stage} · {status.processed||0}/{status.total} stocks evaluated · {status.failed||0} unavailable{status.trainingCycles? " · "+status.trainingCycles+" training cycles":""}</p>}
    {status.complete&&<>
      <p>Market: <strong>{status.marketDirection}</strong> · {status.eligible} eligible stocks · threshold {status.threshold}% · model exposure {status.exposure}%.</p>
      {status.indexSource&&<p>Market reference: {status.indexSource}.</p>}
      {!status.picks?.length&&<p>No scenario meets the adaptive model threshold. The reference simulation has zero modeled exposure; the ranking shows research candidates.</p>}
      {!!rows.length&&<>
        <div className="foxorox-table-scroll" style={{overflowX:"auto"}}><table>
          <caption>Expected-value ranking · threshold status</caption>
          <thead><tr><th>Company / ticker</th><th>Direction</th><th>Sessions</th><th>Direction estimate</th><th>Net EV</th><th>Reference weight</th><th>Model threshold</th></tr></thead>
          <tbody>{rows.map(p=><tr key={p.symbol}><td><button className="logout-btn" onClick={()=>setSymbol(p.symbol)}>{p.symbol}</button> {p.company}</td><td>{p.direction==="bullish"?"Bullish":"Bearish"}</td><td>{p.sessions}</td><td>{money(p.probability)}%</td><td>{money(p.expectedValue)}%</td><td>{money(p.modelWeight)}%</td><td>{p.signal==="watch"?"Below threshold":"Threshold met"}</td></tr>)}</tbody>
        </table></div>
        {selected&&<div className="foxorox-diamond-detail" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,300px),1fr))",gap:20,marginTop:20}}>
          <div><h3>{selected.company} · {selected.symbol}</h3>{selected.chart?.length>0&&<Chart points={selected.chart}/>}</div>
          <section className="foxorox-holding-panel">
            <h3>Directional horizon analysis · {selected.symbol}</h3>
            <p><strong>{selected.direction==="bullish"?"Bullish":"Bearish"} · {selected.sessions} sessions</strong></p>
            <p>{selected.signal==="watch"?<>Below the model threshold. {selected.reason}. Hypothetical horizon: {selected.sessions} sessions.</>:<>Simulated entry at the next open; exit at the close of session {selected.sessions}, unless the portfolio stop signals an earlier exit.</>} Direction estimate: {money(selected.probability)}%. Net expected value: {money(selected.expectedValue)}%.</p>
            <p>Reference model weight: {money(selected.modelWeight)}% of starting capital (reference portfolio {status.referenceCapital?.toLocaleString()} {status.currency}). Unused capital stays in cash.</p>
            <table><thead><tr><th>Session</th><th>Direction estimate</th><th>Net EV</th></tr></thead><tbody>{selected.horizons.map(h=><tr key={h.sessions}><td>{h.sessions}{h.sessions===selected.sessions?" · Selected":""}</td><td>{money(h.score)}%</td><td>{money(h.ev)}%</td></tr>)}</tbody></table>
            <p>Estimates are uncalibrated model scores, not guarantees of profit or of uninterrupted trend. Net EV uses hypothetical spread, fees and borrow costs; actual costs can differ.</p>
          </section>
        </div>}
        {!!status.picks?.length&&<button className="logout-btn" type="button" onClick={()=>{if(holdings.length&&!window.confirm("Replace your saved portfolio with the new scan?"))return;resetCycle();saveHoldings(status.picks.map(p=>({symbol:p.symbol,side:p.direction,entryPrice:"",weight:p.modelWeight,exitPrice:"",costPercent:"0"})));}}>Use scan as portfolio template</button>}
      </>}
    </>}
    <h3>Monitor an existing Amber portfolio</h3>
    {triggeredAt&&<p role="alert" style={{color:"#ff8b8b"}}>Portfolio stop triggered on {triggeredAt}. The historical threshold breach remains recorded for this cycle even if prices recover.</p>}
    {holdings.length>0&&<button type="button" className="logout-btn" onClick={()=>{if(window.confirm("Clear all saved holdings and start a new cycle?")){resetCycle();saveHoldings([])}}}>Clear portfolio / new cycle</button>}
    <p>Enter actual entry prices and original capital weights. Leave exit blank for open positions; enter the actual closing fill for exited positions. Enter estimated or actual costs as a percent of each position. The monitor uses latest completed close, not intraday prices. Keep the same cycle until all positions are closed.</p>
    {holdings.length>0?<form onSubmit={checkPortfolio}>
      {holdings.map((p,i)=><fieldset key={i} style={{padding:12,border:"1px solid #666",marginBottom:8}}>
        <legend>{p.symbol} · {p.side==="bullish"?"Bullish":"Bearish"}</legend>
        <label>Ticker<input required value={p.symbol} onChange={e=>setField(i,"symbol",e.target.value.toUpperCase())}/></label>
        <label>Direction<select value={p.side} onChange={e=>setField(i,"side",e.target.value)}><option value="bullish">Bullish</option><option value="bearish">Bearish</option></select></label>
        <label>Entry price<input required type="number" step="any" min="0.000001" value={p.entryPrice} onChange={e=>setField(i,"entryPrice",e.target.value)}/></label>
        <label>Capital weight (%)<input required type="number" step="any" min=".001" max="100" value={p.weight} onChange={e=>setField(i,"weight",e.target.value)}/></label>
        <label>Exit price (optional)<input type="number" step="any" min=".000001" value={p.exitPrice} onChange={e=>setField(i,"exitPrice",e.target.value)}/></label>
        <label>Costs (%)<input required type="number" step="any" min="0" max="100" value={p.costPercent} onChange={e=>setField(i,"costPercent",e.target.value)}/></label>
        <button type="button" onClick={()=>saveHoldings(holdings.filter((_,k)=>k!==i))}>Remove</button>
      </fieldset>)}
      <button className="logout-btn" disabled={monitorBusy}>{monitorBusy?"Checking…":"Check portfolio threshold"}</button>
    </form>:<p>No portfolio saved on this browser.</p>}
    {holdings.length<6&&<button type="button" className="logout-btn" onClick={()=>saveHoldings([...holdings,{symbol:"",side:"bullish",entryPrice:"",weight:"",exitPrice:"",costPercent:"0"}])}>Add position</button>}
    {monitorError&&<p role="alert">{monitorError}</p>}
    {monitor&&<p role="status" style={{color:monitor.stopTriggered?"#ff8b8b":"#ffc66c"}}>Portfolio return at {monitor.asOf}: <strong>{money(monitor.returnPercent)}%</strong>. {monitor.stopTriggered?"Portfolio threshold breached — a statistical observation, not an instruction to transact.":"Portfolio threshold not breached."}</p>}
    <p>Portfolio inputs are saved locally and sent to the analysis server when a calculation is requested. No broker connection or orders. Amber Aggressive can experience substantial drawdowns, and a 3% trigger is not a guaranteed maximum loss. Short availability depends on the broker.</p>
  </div>;
}
