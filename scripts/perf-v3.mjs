import {chromium} from "playwright";
import {spawn} from "node:child_process";
import fs from "node:fs";
const server=spawn(process.execPath,["scripts/serve-web.mjs"],{stdio:"ignore"});
try{
 await new Promise(r=>setTimeout(r,700));let opts={headless:true,args:["--no-sandbox"]};
 if(process.env.SERVER_CHROMIUM==="1"){const c=(await import("@sparticuz/chromium")).default;opts={executablePath:await c.executablePath(),headless:true,args:c.args}}
 const browser=await chromium.launch(opts);
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 await page.goto("http://127.0.0.1:8080");await page.getByTestId("spin").waitFor();
 await page.evaluate(()=>{const orig=crypto.getRandomValues.bind(crypto);let calls=0;crypto.getRandomValues=(arr)=>{if(arr.byteLength!==256)return orig(arr);let view=new DataView(arr.buffer,arr.byteOffset,arr.byteLength);for(let i=0;i<64;i++){let index=calls*64+i,code=(Math.floor(index/7)*3+index%7*5)%8;if(index<5)code=0;if([14,31,45].includes(index))code=8;let v=code===8?.999:(code*125+60)/1012;view.setUint32(i*4,Math.floor(v*4294967296));}calls++;return arr;}});
 const start=await page.evaluate(()=>{window.frames=[];window.frameRun=true;let last=performance.now();const tick=t=>{window.frames.push(t-last);last=t;if(window.frameRun)requestAnimationFrame(tick)};requestAnimationFrame(tick);return performance.now()});
 await page.getByTestId("spin").click();await page.waitForTimeout(3000);
 const frame=await page.evaluate(()=>{window.frameRun=false;return window.frames.slice(1).filter(t=>t>0)});
 frame.sort((a,b)=>a-b);const avg=frame.reduce((a,b)=>a+b,0)/frame.length;
 const result={environment:"Chromium headless, viewport 390×844, ordinateur virtuel (pas un téléphone physique)",durationMs:3000,samples:frame.length,meanIntervalMs:avg,medianIntervalMs:frame[Math.floor(frame.length*.5)],p95IntervalMs:frame[Math.floor(frame.length*.95)],effectiveFps:1000/avg,intervalsOver33ms:frame.filter(t=>t>33.4).length};
 console.log(JSON.stringify(result,null,2));fs.writeFileSync("docs/performance-web-v3.json",JSON.stringify(result,null,2));
 }finally{await browser.close()}
}finally{server.kill()}
