import React,{act} from "react";
import {createRoot} from "react-dom/client";
import {TextDecoder,TextEncoder} from "util";
import BrowserAnalyzer from "./BrowserAnalyzer";
global.IS_REACT_ACT_ENVIRONMENT=true;
global.TextDecoder=TextDecoder;
function stream(events){return {ok:true,body:{getReader:()=>{let done=false;return {read:async()=>done?{done:true}:(done=true,{done:false,value:new TextEncoder().encode(events.map(e=>JSON.stringify(e)).join("\n")+"\n")})}}}}}
test("dual entitlement enables both strategies; Amber scans WIG20 and shows portfolio stop",async()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 const user={uid:"test-amber",getIdToken:async()=>"token"};
 localStorage.clear();
 global.fetch=jest.fn(async()=>stream([{total:20,asOf:"2026-12-21"},{complete:true,processed:20,failed:0,eligible:10,marketDirection:"neutral",threshold:.15,exposure:16.66,referenceCapital:400000,currency:"PLN",picks:[{symbol:"KGH.WA",company:"KGHM",direction:"bullish",sessions:4,probability:62,expectedValue:1.2,modelWeight:16.66,horizons:[{sessions:4,score:62,ev:1.2}],chart:[]}]}]));
 await act(async()=>root.render(<BrowserAnalyzer user={user} canUseDiamond canUseAmber/>));
 const button=label=>[...host.querySelectorAll("button")].find(b=>b.textContent===label);
 expect(button("💎 Diamond")).toBeTruthy();expect(button("🟠 Amber Aggressive")).toBeTruthy();
 await act(async()=>button("🟠 Amber Aggressive").click());
 const market=[...host.querySelectorAll("select")].find(x=>[...x.options].some(o=>o.value==="wig20")&&!x.name);
 await act(async()=>{market.value="wig20";market.dispatchEvent(new Event("change",{bubbles:true}));});
 await act(async()=>button("Run Amber Aggressive scan").click());
 expect(JSON.parse(global.fetch.mock.calls[0][1].body).index).toBe("wig20");
 expect(host.textContent).toContain("KGHM");
 expect(host.textContent).toContain("4 sessions");
 expect(host.textContent).toContain("−3%");
 await act(async()=>button("Use scan as portfolio template").click());
 expect(host.textContent).toContain("Capital weight");
 await act(async()=>button("💎 Diamond").click());
 expect(button("Run Diamond scan")).toBeTruthy();
 await act(async()=>root.unmount());host.remove();
});
test("Amber-only account opens Amber and does not expose Diamond",async()=>{
 const host=document.createElement("div");document.body.appendChild(host);const root=createRoot(host);
 await act(async()=>root.render(<BrowserAnalyzer user={{uid:"only",getIdToken:async()=>"token"}} canUseAmber canUseStandard={false}/>));
 expect(host.textContent).toContain("Run Amber Aggressive scan");
 expect(host.textContent).not.toContain("Run Diamond scan");
 expect(host.querySelector("fieldset").disabled).toBe(true);
 await act(async()=>root.unmount());host.remove();
});
