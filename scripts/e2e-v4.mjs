import {chromium} from "playwright";
import {spawn} from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs";
const server=spawn(process.execPath,["scripts/serve-web.mjs"],{stdio:"inherit"});
fs.mkdirSync("screenshots-v4",{recursive:true});
try{
 await new Promise(r=>setTimeout(r,700));
 let launch={headless:true,args:["--no-sandbox"]};
 if(process.env.SERVER_CHROMIUM==="1"){const c=(await import("@sparticuz/chromium")).default;launch={executablePath:await c.executablePath(),headless:true,args:[...c.args,"--autoplay-policy=no-user-gesture-required"]};}
 const browser=await chromium.launch(launch);
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  const errors=[];page.on("pageerror",e=>{errors.push(e.message);console.log("JS ERROR",e.message)});
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile);
  const screenshot=(name)=>page.screenshot({path:"screenshots-v4/"+name+".png",fullPage:true});
  const go=async(id)=>{await page.getByTestId("tab-home").click();await page.getByRole("button",{name:id,exact:true}).click()};
  await page.addInitScript(()=>{window.__media=[];window.__mediaInstances=new Set();const play=HTMLMediaElement.prototype.play,pause=HTMLMediaElement.prototype.pause;HTMLMediaElement.prototype.play=function(){window.__mediaInstances.add(this);window.__media.push({type:"play",at:Date.now(),src:this.src});return play.call(this)};HTMLMediaElement.prototype.pause=function(){window.__media.push({type:"pause",at:Date.now(),src:this.src});return pause.call(this)};window.__origRandom=crypto.getRandomValues.bind(crypto)});
  await page.goto("http://127.0.0.1:8080");await page.getByTestId("home-screen").waitFor();assert.equal((await state()).balance,"1000000");
  await screenshot("home-390");
  await page.getByTestId("tab-profile").click();await page.getByText("Paramètres et sauvegarde",{exact:true}).click();await page.getByText("Réduite",{exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.settings.animation==="reduced");
  await page.getByText("Playlist · 20 pistes",{exact:true}).click();await page.getByText("Soft Horizon",{exact:true}).waitFor();await screenshot("settings-390");
  const fixture=async(mode)=>page.evaluate(mode=>{
   const original=window.__origRandom,weights=mode==="m1"||mode==="free"?[298500,248750,159200,119400,79600,59700,19900,9950,5000]:[217800,198000,178200,158400,138600,99000,10000];let pos=0;
   crypto.getRandomValues=(arr)=>{if(arr.byteLength!==256)return original(arr);const v=new DataView(arr.buffer,arr.byteOffset,arr.byteLength);for(let i=0;i<64;i++){const j=pos++,n=weights.length-1;let code=j%n,u=0;
    if(mode==="wheel")u=Math.floor(.985*4294967296);
    else {if(mode==="m1"&&j<5)code=0;if(mode==="m1"&&[14,31,45].includes(j))code=8;if(mode==="m2"&&j<24&&j%3===0)code=0;if(mode==="m2"&&j===30){u=0;}else{const lower=weights.slice(0,code).reduce((a,b)=>a+b,0);u=lower+Math.floor(weights[code]/2);}}
    v.setUint32(i*4,u);}
    return arr};
  },mode);
  await go("Crystal Rush");await page.getByTestId("spin-v4").waitFor();assert.equal(await page.locator('[data-testid^="gem-"]').count(),49);await screenshot("crystal-390");
  await fixture("m1");await page.getByTestId("spin-v4").click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.v4.records["crystal-rush"].length===1);
  let p=await state();const a=p.v4.records["crystal-rush"][0];assert(a.cascadeCount>=1);assert.equal(a.award,10);assert.equal(p.v4.bonuses["crystal-rush"].remaining,10);assert.equal(p.transactions.filter(t=>t.kind==="bet").length,1);console.log("M1",a.cascadeCount,a.award,a.reward);
  await page.waitForFunction(()=>document.querySelector('[data-testid="spin-v4"]').getAttribute("aria-disabled")!=="true");await screenshot("crystal-result-390");if(await page.getByTestId("victory-modal").count())await page.getByRole("button",{name:"Fermer",exact:true}).click();
  await fixture("free");const balance=p.balance;await page.getByTestId("spin-v4").click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.v4.records["crystal-rush"].length===2);p=await state();assert.equal(p.balance,balance);assert.equal(p.v4.bonuses["crystal-rush"].remaining,9);
  if(await page.getByTestId("victory-modal").count())await page.getByRole("button",{name:"Fermer",exact:true}).click();await go("Abyssal Surge");assert.equal(await page.locator('[data-testid^="gem-"]').count(),30);await screenshot("abyss-390");await fixture("m2");await page.getByTestId("spin-v4").click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.v4.records["abyssal-surge"].length===1);p=await state();assert(p.v4.records["abyssal-surge"][0].cascadeCount>=1);await page.waitForFunction(()=>document.querySelector('[data-testid="spin-v4"]').getAttribute("aria-disabled")!=="true");
  if(await page.getByTestId("victory-modal").count())await page.getByRole("button",{name:"Fermer",exact:true}).click();await go("Roue quotidienne");await fixture("wheel");await screenshot("wheel-390");await page.getByText("Tourner la roue",{exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.v4.wheel.length===1);p=await state();assert.equal(p.v4.wheel[0].reward,"10000000");await page.getByText("100 000 crédits ajoutés",{exact:true}).waitFor({timeout:15000});await screenshot("wheel-result-390");
  await go("Boutique");await page.getByRole("button",{name:"Thème Océan",exact:true}).click();await page.getByText("Acheter le pack",{exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.inventory.includes("ocean"));await page.getByText("Équiper",{exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem("prism-nexus-v1")).profile.equippedSlots.theme==="ocean");await screenshot("shop-390");await page.getByText("‹ Retour à la boutique",{exact:true}).click();
  await go("Abyssal Surge");await page.getByText("ÉDITION OCÉAN",{exact:true}).waitFor();await screenshot("ocean-390");
  await page.getByTestId("tab-history").click();await page.getByText("Évolution du solde personnel",{exact:true}).waitFor();await screenshot("history-390");await page.getByText("50 derniers tours",{exact:true}).click();await page.getByText("Spin gratuit",{exact:true}).waitFor();await screenshot("records-390");
  await page.getByTestId("tab-collection").click();await page.getByText("Rubis",{exact:true}).waitFor();await screenshot("collection-390");
  await page.getByTestId("tab-rankings").click();await page.getByText("Connectez un compte depuis Profil pour accéder aux classements.",{exact:true}).waitFor();await screenshot("rankings-390");
  await page.getByTestId("tab-profile").click();await screenshot("profile-390");
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent("prism:foreground",{detail:false})));await page.waitForTimeout(500);assert(await page.evaluate(()=>window.__media.some(x=>x.type==="play")));assert.equal(await page.evaluate(()=>[...window.__mediaInstances].filter(m=>!m.paused).length),0);
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent("prism:foreground",{detail:true})));
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.context().setOffline(true);await page.reload();await page.getByTestId("home-screen").waitFor();p=await state();assert.equal(p.v4.records["crystal-rush"].length,2);assert.equal(p.v4.records["abyssal-surge"].length,1);assert.equal(p.v4.bonuses["crystal-rush"].remaining,9);assert.equal(p.equippedSlots.theme,"ocean");await go("Abyssal Surge");await page.getByTestId("spin-v4").waitFor();
  await page.context().setOffline(false);
  for(const [w,h] of [[360,740],[412,915],[768,1024]]){
   await page.setViewportSize({width:w,height:h});
   for(const name of ["home","history","collection","rankings","profile"]){await page.getByTestId("tab-"+name).click();await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,"horizontal overflow "+w+" "+name);}
   for(const machine of ["Crystal Rush","Abyssal Surge"]){await go(machine);await page.waitForTimeout(80);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await screenshot(machine.toLowerCase().replace(" ","-")+"-"+w);}
  }
  assert.deepEqual(errors,[]);console.log("E2E V4 : 2 machines, cascades/bonus, solde, roue, achat/activation Océan, historique, collection, profil, audio, PWA hors ligne, 4 tailles OK");
 }finally{await browser.close()}
}finally{server.kill()}
