import {test} from "node:test";
import assert from "node:assert/strict";
import {crystal,abyss,validateConfig,gameIds,machines,type GameConfig} from "../src/v4/config.ts";
import {blankPositions,findGroups,spinV4} from "../src/v4/engine.ts";
import {createV4Profile,migrateV4,playV4,spinWheel,wheelRemaining,DAY,assertV4} from "../src/v4/state.ts";
import {createProfile,assertProfile} from "../src/core/profile.ts";
import {seededRandom} from "../src/engine/random.ts";
const stable=(c:GameConfig)=>Array.from({length:c.rows},(_,r)=>Array.from({length:c.cols},(_,col)=>c.symbols[(r*c.cols+col)%(c.symbols.length-1)].id));
const stable2=()=>Array.from({length:5},(_,r)=>Array.from({length:6},(_,col)=>abyss.symbols[(r+col)%6].id));
const rng=()=>seededRandom(42);
test("V4 approved configurations: weights, dimensions, rarity and limits",()=>{
 for(const id of gameIds)assert.equal(validateConfig(machines[id]),machines[id]);
 assert.equal(crystal.rows*crystal.cols,49);assert.equal(abyss.rows*abyss.cols,30);assert.equal(crystal.symbols.at(-1)?.weight,5000);assert.equal(abyss.symbols.at(-1)?.weight,10000);
 assert.throws(()=>validateConfig({...crystal,symbols:crystal.symbols.map((s,i)=>i===0?{...s,weight:s.weight+1}:s)}));
 assert.throws(()=>validateConfig({...crystal,rows:100}));assert.throws(()=>validateConfig({...abyss,wave:{...abyss.wave,chance:1000001}}));
});
test("Crystal clusters: four refused, five accepted, diagonals excluded, disjoint groups",()=>{
 const g=stable(crystal);for(let i=0;i<4;i++)g[0][i]="scatter";for(let i=0;i<4;i++)g[0][i]="ruby";
 // all other cells special to avoid accidental neighbouring groups.
 const b=Array.from({length:7},()=>Array(7).fill("scatter"));for(let i=0;i<4;i++)b[0][i]="ruby";
 assert.equal(findGroups(b,crystal).length,0);b[0][4]="ruby";assert.equal(findGroups(b,crystal)[0].cells.length,5);
 for(let i=0;i<5;i++)b[2][i]="emerald";assert.equal(findGroups(b,crystal).length,2);
 const diagonal=Array.from({length:7},()=>Array(7).fill("scatter"));for(let i=0;i<7;i++)diagonal[i][i]="ruby";assert.equal(findGroups(diagonal,crystal).length,0);
});
test("Crystal uses sum of active positions before doubling, gravity retains coordinate states",()=>{
 const grid=Array.from({length:7},()=>Array(7).fill("scatter"));for(let i=0;i<5;i++)grid[3][i]="ruby";
 const levels=blankPositions(crystal);levels[3][0]="2";levels[3][1]="4";
 const r=spinV4(crystal,10000n,rng(),{free:true,positions:levels,initial:grid});
 assert.equal(r.groups[0].multiplier,"6");assert.equal(r.groups[0].reward,"1800");
 assert.deepEqual(r.frames[0].afterPositions[3].slice(0,5),["4","8","2","2","2"]);assert.equal(r.frames[0].afterPositions[4][0],"0");
 assert.ok(r.frames[0].moves.some(m=>!m.fresh&&m.from.row===2&&m.to.row===3));assert.equal(r.freeAwarded,0);
});
test("BigInt uncapped active sum, reset on paid spin",()=>{
 const grid=Array.from({length:7},()=>Array(7).fill("scatter"));for(let i=0;i<5;i++)grid[0][i]="ruby";
 const p=blankPositions(crystal);p[0][0]=String(2n**120n);
 const r=spinV4(crystal,10000n,rng(),{free:true,positions:p,initial:grid});
 assert.equal(r.groups[0].multiplier,p[0][0]);assert.equal(r.frames[0].afterPositions[0][0],String(2n**121n));assert.ok(BigInt(r.reward)>2n**120n);
 assert.equal(spinV4(crystal,10000n,rng(),{positions:p,initial:grid}).groups[0].multiplier,"1");
});
test("Scatter thresholds, no retrigger and no duplicate count",()=>{
 for(let n=0;n<=8;n++){
  const g=stable(crystal);for(let i=0;i<n;i++)g[Math.floor(i/7)][i%7]="scatter";
  const r=spinV4(crystal,10000n,rng(),{initial:g});assert.equal(r.scatters,n);
  assert.equal(r.freeAwarded,n<3?0:n>=7?30:10+(n-3)*5);
  assert.equal(spinV4(crystal,10000n,rng(),{initial:g,free:true}).freeAwarded,0);
 }
});
test("Abyss eight anywhere, wave total, carry only winning and no retroactivity",()=>{
 const g=stable2();for(let i=0;i<8;i++){const k=i*3;g[Math.floor(k/6)][k%6]="quartz";}
 const groups=findGroups(g,abyss);assert.ok(groups.find(x=>x.symbol==="quartz")!.cells.length>=8);
 const r=spinV4(abyss,10000n,rng(),{initial:g,wave:[2,5,10],free:true,carry:"0"});
 assert.equal(r.multiplier,"17");assert.equal(r.carry,"17");assert.equal(BigInt(r.reward),BigInt(r.base)*17n);
 const next=spinV4(abyss,10000n,rng(),{initial:g,wave:[2],free:true,carry:r.carry});
 assert.equal(next.carry,"19");assert.equal(next.multiplier,"19");
 const no=spinV4(abyss,10000n,rng(),{initial:stable2(),wave:[1000],free:true,carry:"19"});
 assert.equal(no.reward,"0");assert.equal(no.carry,"19");
});
test("Tracing and headless simulation identical at same seeds",()=>{
 for(const c of [crystal,abyss])for(let i=0;i<80;i++){
 const a=spinV4(c,10000n,seededRandom(i)),b=spinV4(c,10000n,seededRandom(i),{trace:false});
 assert.deepEqual({...a,frames:[]},b);assert.equal(a.cascadeCount,a.frames.length);assert.equal(findGroups(a.finalGrid,c).length,0);
 }
});
test("Bonus pending, resume persisted, atomic settlement and duplicate rejection",()=>{
 let p=createV4Profile("Foodjubi","p",1);
 const g=stable(crystal);for(let i=0;i<3;i++)g[0][i]="scatter";
 const first=playV4(p,"crystal-rush",1000n,rng(),"first",2,{initial:g});p=first.profile;
 assert.equal(p.v4!.bonuses["crystal-rush"]?.remaining,10);assert.equal(p.balance,"999000");
 const win=Array.from({length:7},()=>Array(7).fill("scatter"));for(let i=0;i<5;i++)win[0][i]="ruby";
 const b=p.v4!.bonuses["crystal-rush"]!;b.remaining=2; // isolate two free spins as controlled test state
 const x=playV4(p,"crystal-rush",999999n,rng(),"second",3,{initial:win});p=x.profile;
 assert.equal(p.balance,"999000");assert.equal(p.v4!.bonuses["crystal-rush"]?.pending,x.result.reward);assert.equal(x.record.stake,"1000");
 p=assertProfile(JSON.parse(JSON.stringify(p)));assert.throws(()=>playV4(p,"crystal-rush",1000n,rng(),"second"));
 const y=playV4(p,"crystal-rush",1n,rng(),"third",4,{initial:win});p=y.profile;
 assert.equal(p.v4!.bonuses["crystal-rush"],undefined);assert.equal(BigInt(p.balance),999000n+BigInt(x.result.reward)+BigInt(y.result.reward));
 assert.equal(p.transactions.filter(t=>t.id==="first-session").length,1);assertProfile(p);
});
test("Abyss bonus starts at four and retriggers at three",()=>{
 const g=stable2();for(let i=0;i<4;i++)g[0][i]="scatter";
 assert.equal(spinV4(abyss,1000n,rng(),{initial:g,wave:[]}).freeAwarded,15);
 g[0][3]="jade";assert.equal(spinV4(abyss,1000n,rng(),{initial:g,wave:[]}).freeAwarded,0);
 assert.equal(spinV4(abyss,1000n,rng(),{initial:g,wave:[],free:true}).freeAwarded,5);
});
test("Wheel exact cooldown and persisted unique reward; migration preserves legacy balance",()=>{
 const old=createProfile("Legacy","id",1),p=migrateV4(old);assert.equal(p.balance,old.balance);assert.deepEqual(p.transactions,JSON.parse(JSON.stringify(old.transactions)));
 const a=spinWheel(p,{next:()=>0},"w",1000);assert.equal(a.record.reward,"500000");assert.equal(wheelRemaining(a.profile,1001),DAY-1);assert.throws(()=>spinWheel(a.profile,rng(),"w2",1001));
 assert.equal(wheelRemaining(a.profile,1000+DAY),0);assertProfile(a.profile);assert.throws(()=>spinWheel(a.profile,rng(),"w",1000+DAY));
});
test("ledger property: 120 paid and free transactions maintain exact nonnegative balance",()=>{
 let p=createV4Profile("Test","test",1);for(let i=0;i<120;i++){const m=gameIds[i%2];if(BigInt(p.balance)<1000n&&!p.v4!.bonuses[m])break;p=playV4(p,m,1000n,seededRandom(i),"t"+i,i+2).profile;assertProfile(p);}
 for(const m of gameIds)assert.ok(p.v4!.records[m].length<=50);
 assert.equal(p.transactions.reduce((a,t)=>a+BigInt(t.amount),0n),BigInt(p.balance));assertV4(p);
});
