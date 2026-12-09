import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { analyzerUrl, CandleChart } from "./BrowserAnalyzer";
import { useBlogReports } from "./TipsNextMonth";
import AccountMenu from "./AccountMenu";
import "./MarketWorkspace.css";

const stocks = [
  ["NVDA","NVIDIA",72,28], ["MSFT","Microsoft",68,32], ["TSLA","Tesla",42,58],
  ["AAPL","Apple",59,41], ["AMZN","Amazon",46,54], ["GOOGL","Alphabet",53,47]
];
const modern = process.env.REACT_APP_ENABLE_NEW_THREE_DAY_PRICES === "true";
const plans = {
  Basic: { scope:"Nasdaq 100 and S&P 500", offers:[["basic_three_day",modern?8:3,"every 3 days"],["basic_monthly",79.99,"per month"],["basic_yearly",799,"per year"]] },
  Premium: { scope:"US, European and Japanese indices", offers:[...(modern?[["premium_three_day",13,"every 3 days"]]:[]),["global_monthly",129,"per month"],["global_yearly",1290,"per year"]] },
  Forex: { scope:"Major currency pairs", offers:[["forex_monthly",8.99,"per month"]] }
};

// Deterministic illustration, independent of the production market feed.
function sampleSeries(seed) {
  const points = [];
  for (let day=0; day<54; day++) {
    const open = points.length ? points[points.length-1].close : 100;
    const close = open + Math.sin(day*1.7+seed)*2 + Math.cos(day*.42+seed)*1.5 + .32;
    const date = new Date(Date.UTC(2026,8,1+day));
    if ([0,6].includes(date.getUTCDay())) continue;
    points.push({open,close,high:Math.max(open,close)+.8,low:Math.min(open,close)-.7,date:date.toISOString().slice(0,10)});
  }
  const sessions = points;
  return sessions.map((p,i)=>{
    const average = n => i+1<n ? null : sessions.slice(i+1-n,i+1).reduce((s,v)=>s+v.close,0)/n;
    return {...p,sma5:average(5),sma21:average(21)};
  });
}
const charts = stocks.map((_,i)=>sampleSeries(i));
export default function MarketWorkspace({user,subscribe}) {
  const [selected,select] = useState(stocks[0][0]);
  const [bear,setBear] = useState(false);
  const [family,setFamily] = useState("Basic");
  const [owned,setOwned] = useState(null);
  const {reports,failed} = useBlogReports();
  useEffect(()=>{
    if (!user || !analyzerUrl) return;
    const controller = new AbortController();
    user.getIdToken().then(token=>fetch(analyzerUrl+"/my-plans",{headers:{Authorization:"Bearer "+token},signal:controller.signal})).then(r=>r.ok?r.json():Promise.reject()).then(data=>{if(!controller.signal.aborted)setOwned(data.plans);}).catch(()=>{});
    return ()=>controller.abort();
  },[user]);
  const index = stocks.findIndex(row=>row[0]===selected);
  const column = bear?3:2;
  const analyzer = user?"/dashboard":"/login";
  const openChart = ticker => {
    select(ticker);
    if(window.matchMedia("(max-width: 980px)").matches) document.getElementById("sample-chart")?.scrollIntoView({block:"start"});
  };
  return <div className="market-shell">
    <aside className="market-rail"><a className="market-logo" href="#markets"><img src="/logo-foxorox.png" alt=""/>Foxorox</a>
      <nav aria-label="Workspace"><a href="#markets">Markets</a><Link to={analyzer} state={{from:"/dashboard"}}>Analyzer</Link><a href="#research">Research</a><a href="#plans">Plans</a></nav>
      <div className="market-account">{user?<><AccountMenu user={user} plans={owned?.join(", ") || "Account details"}/><Link to="/dashboard">Dashboard</Link></>:<Link to="/login">Sign in ↗</Link>}</div>
    </aside>
    <main className="market-main" id="markets"><header><span>FOXOROX / MARKETS</span><h1>Market overview</h1><p>Explore a sample index scan, then run your own analysis.</p></header>
    <div className="market-grid"><section className="market-card"><small>ILLUSTRATIVE SCAN · 23 OCT 2026</small><h2>Nasdaq 100</h2>
      <div className="market-tabs">{["Bullish","Bearish"].map((label,i)=><button key={label} aria-pressed={bear===Boolean(i)} onClick={()=>setBear(Boolean(i))}>{label}</button>)}</div>
      <div className="market-row labels"><span>Company</span><span>Candle probability ↓</span></div>
      {[...stocks].sort((a,b)=>b[column]-a[column]).map(row=><button key={row[0]} className="market-row" aria-pressed={selected===row[0]} onClick={()=>openChart(row[0])}><span><b>{row[0]}</b><em>{row[1]}</em></span><strong>{row[column]}%</strong></button>)}
      <Link className="market-action" to={analyzer} state={{from:"/dashboard"}}>Open analyzer →</Link></section>
      <section id="sample-chart" className="market-card"><small>SAMPLE CHART · USD</small><h2>{selected}</h2><p>{stocks[index][1]}</p><CandleChart points={charts[index]}/><a href="#markets" className="market-back">↑ Back to ranking</a></section></div>
    <section id="research"><div className="market-heading"><h2>Research</h2><a href="/blog/">All reports ↗</a></div>
      {failed && <p>Reports are available in the blog archive.</p>}{!failed&&!reports&&<p>Loading reports…</p>}
      {reports?.slice(0,5).map(r=><article key={r.path}>{r.image&&<img src={r.image} alt="" loading="lazy"/>}<div><small>{r.date} · {r.sentiment}</small><h3><a href={r.path}>{r.title}</a></h3><p>{r.summary}</p>{r.date==="2026-12-05"&&<button onClick={()=>{select("TSLA");document.getElementById("sample-chart").scrollIntoView();}}>Open TSLA sample chart ↗</button>}</div></article>)}</section>
    <section id="plans"><h2>Choose your coverage</h2><div className="market-tabs">{Object.keys(plans).map(name=><button key={name} aria-pressed={family===name} onClick={()=>setFamily(name)}>{name}</button>)}</div>
    <p>{plans[family].scope}</p><div className="market-offers">{plans[family].offers.map(([id,price,period])=>{
      const current = owned?.some(name=>name.toLowerCase().replace("global","premium").replace(/[^a-z0-9]/g,"")===id.replace("global","premium").replace("three_day","3day").replaceAll("_",""));
      return <div key={id}><b>${price}</b><p>Renews {period==="every 3 days"?period:period==="per month"?"monthly":"yearly"}</p><button disabled={current} onClick={()=>subscribe(id)}>{current?"Current plan":"Select plan"}</button></div>;
    })}</div></section><footer><Link to="/features">Features</Link><Link to="/faq">FAQ</Link><Link to="/contact">Contact</Link><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/classic">Classic view</Link></footer></main></div>;
}
