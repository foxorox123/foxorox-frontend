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
      {symbol:"NVDA",company:"Nvidia",direction:"bearish",probability:80.86,slope:-1.277,tau:-.7,p:.001,chart},
      {symbol:"ROL",company:"Rollins",direction:"bearish",probability:79.33,slope:-.203,tau:-.4,p:.002,chart},
    ]},
  ];
  global.fetch = jest.fn(async () => ({ok:true,body:{getReader:()=>{
    let read = false;
    return {read: async () => read ? {done:true} : (read=true,{done:false,value:new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join("\n")+"\n")})};
  }}}));
  await act(async()=>root.render(<BrowserAnalyzer user={user} canUseDiamond />));
  const checkbox=host.querySelector('input[type="checkbox"]');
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
  await act(async()=>[...host.querySelectorAll("table button")].find(b=>b.textContent==="Rollins").click());
  expect(host.querySelector(".foxorox-diamond-chart h3").textContent).toContain("Rollins (ROL)");
  await act(async()=>checkbox.click());
  expect(fieldset.disabled).toBe(false);
  await act(async()=>root.unmount());
  host.remove();
  canvas.mockRestore();
});
