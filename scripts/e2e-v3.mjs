import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const server=spawn(process.execPath,["scripts/serve-web.mjs"],{stdio:"inherit"});
try{
 await new Promise(r=>setTimeout(r,700));let launch={headless:true,args:["--no-sandbox"]};
 if(process.env.SERVER_CHROMIUM==="1"){const c=(await import("@sparticuz/chromium")).default;launch={executablePath:await c.executablePath(),headless:true,args:[...c.args,"--autoplay-policy=no-user-gesture-required"]}}
 const browser=await chromium.launch(launch);
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 const errors=[];page.on("pageerror",e=>{errors.push(e.message);console.log("JS ERROR",e.message)});
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile);
 // Instrument actual browser media playback, including detached Audio objects.
 await page.addInitScript(()=>{window.__media=[];window.__mediaInstances=new Set();const play=HTMLMediaElement.prototype.play;const pause=HTMLMediaElement.prototype.pause;HTMLMediaElement.prototype.play=function(){window.__mediaInstances.add(this);window.__media.push({type:"play",at:Date.now(),src:this.src});return play.call(this)};HTMLMediaElement.prototype.pause=function(){window.__media.push({type:"pause",at:Date.now(),src:this.src});return pause.call(this)};});
 await page.goto("http://127.0.0.1:8080");await page.getByTestId("spin").waitFor();
 assert.equal(await page.locator('[data-testid^="gem-"]').count(),49);assert.equal((await state()).balance,"100000000");
 console.log("initial layout",await page.getByTestId("spin").boundingBox());await page.screenshot({path:"screenshots-v3/machine-390.png",fullPage:true});
 // Force only the controlled browser test RNG to give a reproducible winning cluster and scatters.
 await page.evaluate(()=>{const orig=crypto.getRandomValues.bind(crypto);let calls=0;crypto.getRandomValues=(arr)=>{if(arr.byteLength!==256)return orig(arr);let view=new DataView(arr.buffer,arr.byteOffset,arr.byteLength);for(let i=0;i<64;i++){let index=calls*64+i,code=(Math.floor(index/7)*3+index%7*5)%8;if(index<5)code=0;if([14,31,45].includes(index))code=8;let v=code===8?.999:(code*125+60)/1012;view.setUint32(i*4,Math.floor(v*4294967296));}calls++;return arr;}});
 await page.getByTestId("spin").click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.turns.length===1,{timeout:15000});
 const first=(await state()).turns[0];console.log("fixture",first.result.frames.length,first.result.scatters,first.result.freeAwarded);
 assert.equal((await state()).transactions.filter(t=>t.kind==="bet").length,1);assert.equal(first.result.initialGrid.length,7);
 await page.getByTestId("spin").waitFor();await page.waitForFunction(()=>document.querySelector('[data-testid="spin"]').getAttribute("aria-disabled")!=="true",{timeout:45000}).catch(()=>{});
 await page.screenshot({path:"screenshots-v3/machine-result.png",fullPage:true});
 await page.getByTestId("tab-history").click();await page.getByText("Évolution du solde").waitFor();await page.screenshot({path:"screenshots-v3/history-390.png",fullPage:true});
 await page.getByText("Tous les tours",{exact:true}).click();await page.getByText("Tour classique",{exact:true}).waitFor();await page.screenshot({path:"screenshots-v3/turns-390.png",fullPage:true});
 await page.getByTestId("tab-collection").click();await page.getByText("Rubis",{exact:true}).waitFor();await page.screenshot({path:"screenshots-v3/collection-390.png",fullPage:true});
 await page.getByTestId("tab-settings").click();await page.getByText("Playlist · 20 pistes",{exact:true}).waitFor();await page.getByText("Playlist · 20 pistes",{exact:true}).click();await page.getByText("Soft Horizon",{exact:true}).waitFor();await page.screenshot({path:"screenshots-v3/settings-390.png",fullPage:true});
 // Actual audio callbacks: simulate Android lifecycle signal, wait for pause; no subsequent play while suspended.
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent("prism:foreground",{detail:false})));
 await page.waitForTimeout(500);const log=await page.evaluate(()=>window.__media);assert(log.some(x=>x.type==="play"),"lecture audio active");assert(log.some(x=>x.type==="pause"),"pause audio");assert.equal(await page.evaluate(()=>[...window.__mediaInstances].filter(m=>!m.paused).length),0,"aucune piste active en arrière-plan");const n=log.filter(x=>x.type==="play").length;
 await page.waitForTimeout(500);assert.equal(await page.evaluate(()=>window.__media.filter(x=>x.type==="play").length),n);
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent("prism:foreground",{detail:true})));
 await page.getByTestId("tab-machine").click();
 await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await page.context().setOffline(true);await page.reload();await page.getByTestId("spin").waitFor();assert.equal((await state()).turns.length,1);await page.context().setOffline(false);
 for(const [w,h] of [[360,740],[412,915],[768,1024]]){
  await page.setViewportSize({width:w,height:h});
  for(const name of ["machine","history","collection","settings"]){
   await page.getByTestId("tab-"+name).click();await page.waitForTimeout(160);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"horizontal overflow "+w+" "+name);
   await page.screenshot({path:"screenshots-v3/"+name+"-"+w+".png",fullPage:true});
  }
 }
 assert.deepEqual(errors,[]);console.log("E2E V3 : navigation, 49 symboles, tour atomique, historique, playlist 20 pistes, arrêt audio, offline, trois tailles de viewport OK");
 }finally{await browser.close()}
}finally{server.kill()}
