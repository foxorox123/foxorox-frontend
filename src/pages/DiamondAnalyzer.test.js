import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { TextDecoder, TextEncoder } from "util";
import BrowserAnalyzer from "./BrowserAnalyzer";

global.IS_REACT_ACT_ENVIRONMENT = true;
global.TextDecoder = TextDecoder;

test("Diamond keeps standard controls visible, displays bearish forecasts and allows chart selection", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const user = {getIdToken: async () => "test-token"};
  const chart = [{date:"2026-12-17",open:100,high:102,low:98,close:99,sma5:101,sma21:104}];
  const canvas = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    setTransform:jest.fn(),beginPath:jest.fn(),moveTo:jest.fn(),lineTo:jest.fn(),
    stroke:jest.fn(),fillText:jest.fn(),fillRect:jest.fn()
  });
  global.ResizeObserver = class {observe() {} disconnect() {}};
  const events = [
    {total:2, market:{direction:"bearish",slope:-.181},asOf:"2026-12-17"},
    {complete:true,processed:2,failed:0,eligible:2,picks:[
      {symbol:"NVDA",company:"Nvidia",direction:"bearish",probability:80.86,slope:-1.277,tau:-.7,p:.001,chart,holdingPlan:{preferredSessions:2,preferredScore:87.5,horizons:[{sessions:1,score:80},{sessions:2,score:87.5},{sessions:6,score:80.86}]}},
      {symbol:"ROL",company:"Rollins",direction:"bearish",probability:79.33,slope:-.203,tau:-.4,p:.002,chart,holdingPlan:{preferredSessions:6,preferredScore:79.33,horizons:[{sessions:1,score:60},{sessions:6,score:79.33}]}},
    ]},
  ];
  global.fetch = jest.fn(async () => ({ok:true,body:{getReader:()=>{
    let read = false;
    return {read: async () => read ? {done:true} : (read=true,{done:false,value:new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join("\n")+"\n")})};
  }}}));
  await act(async()=>root.render(<BrowserAnalyzer user={user} canUseDiamond />));
  const checkbox=[...host.querySelectorAll("button")].find(b=>b.textContent==="💎 Diamond");
  const fieldset=host.querySelector("fieldset");
  expect(fieldset.disabled).toBe(false);
  await act(async()=>checkbox.click());
  expect(fieldset.disabled).toBe(true);
  expect(host.querySelector('select[name="index"]')).not.toBeNull();
  const run=[...host.querySelectorAll("button")].find(b=>b.textContent==="Run Diamond scan");
  await act(async()=>run.click());
  expect(host.textContent).toContain("Bearish");
  expect(host.textContent).not.toContain("SHORT");
  expect(host.textContent).toContain("Nvidia (NVDA)");
  expect(host.querySelector(".foxorox-diamond-chart canvas")).not.toBeNull();
  expect(host.querySelector(".foxorox-holding-panel").textContent).toContain("2 sessions");
  expect(host.querySelector(".foxorox-holding-panel").textContent).toContain("87.50%");
  await act(async()=>[...host.querySelectorAll("table button")].find(b=>b.textContent==="Rollins").click());
  expect(host.querySelector(".foxorox-diamond-chart h3").textContent).toContain("Rollins (ROL)");
  expect(host.querySelector(".foxorox-holding-panel").textContent).toContain("6 sessions");
  expect(host.querySelector(".foxorox-holding-panel").textContent).toContain("79.33%");
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Standard").click());
  expect(fieldset.disabled).toBe(false);
  await act(async()=>root.unmount());
  host.remove();
  canvas.mockRestore();
});

test("Diamond explains the reversal guard and does not show a holding plan in a neutral scan", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const user = {getIdToken: async () => "test-token"};
  const events = [
    {total:503,market:{direction:"neutral",original_direction:"short",slope:-.181,momentum_block:true,atr_block:true,ts_block:false},asOf:"2026-12-17"},
    {complete:true,processed:0,failed:0,eligible:0,picks:[]}
  ];
  global.fetch = jest.fn(async () => ({ok:true,body:{getReader:()=>{
    let read = false;
    return {read: async () => read ? {done:true} : (read=true,{done:false,value:new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join("\n")+"\n")})};
  }}}));
  await act(async()=>root.render(<BrowserAnalyzer user={user} canUseDiamond />));
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="💎 Diamond").click());
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Run Diamond scan").click());
  expect(host.textContent).toContain("Reversal guard active");
  expect(host.textContent).toContain("Momentum, ATR");
  expect(host.textContent).toContain("No new entries");
  expect(host.querySelector(".foxorox-holding-panel")).toBeNull();
  await act(async()=>root.unmount());
  host.remove();
});


test("Neutral mode still evaluates and displays conditional strong-trend stocks", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  const user = {getIdToken: async () => "test-token"};
  const events = [
    {total:503,market:{direction:"neutral",original_direction:"short",candidate_direction:"bearish",selection_mode:"strong_trend",slope:-.181,momentum_block:true,atr_block:true,ts_block:false},asOf:"2026-12-17"},
    {complete:true,processed:503,failed:1,eligible:40,selectionPool:10,picks:[{symbol:"NVDA",company:"Nvidia",direction:"bearish",probability:80,slope:-1.5,tau:-.7,p:.001,chart:[],holdingPlan:{preferredSessions:6,preferredScore:80,horizons:[{sessions:6,score:80}]}}]}
  ];
  global.fetch = jest.fn(async () => ({ok:true,body:{getReader:()=>{
    let read = false;
    return {read: async () => read ? {done:true} : (read=true,{done:false,value:new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join("\n")+"\n")})};
  }}}));
  await act(async()=>root.render(<BrowserAnalyzer user={user} canUseDiamond />));
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="💎 Diamond").click());
  await act(async()=>[...host.querySelectorAll("button")].find(b=>b.textContent==="Run Diamond scan").click());
  expect(host.textContent).toContain("503 / 503 stocks evaluated");
  expect(host.textContent).toContain("10 in strongest-trend pool");
  expect(host.textContent).toContain("conditional strong-trend candidates");
  expect(host.textContent).toContain("Nvidia (NVDA)");
  expect(host.querySelector(".foxorox-holding-panel")).not.toBeNull();
  expect(host.textContent).not.toContain("No new positions selected");
  await act(async()=>root.unmount());
  host.remove();
});
