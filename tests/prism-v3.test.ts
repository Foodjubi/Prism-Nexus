import test from "node:test";
import assert from "node:assert/strict";
import {prism,difficulty} from "../src/machines/prism-v3/config.ts";
import {MachineEngine} from "../src/engine/machine-engine.ts";
import {clusterDetector} from "../src/engine/clusters.ts";
import {gravityPlan,scatterAward,spinProgressive} from "../src/engine/progressive.ts";
import {seededRandom} from "../src/engine/random.ts";
import {assertProfile,createProfile,playTurn,duplicate} from "../src/core/profile.ts";
import {migrateV3} from "../src/core/migrate-v3.ts";
import {statistics} from "../src/v3/stats.ts";
import type {Grid} from "../src/engine/types.ts";
const symbols=prism.symbols.slice(0,8).map(s=>s.id);
const fixture=()=>Array.from({length:7},(_,r)=>Array.from({length:7},(_,c)=>symbols[(r*3+c*5)%8]));
test("V3: 49 cases, huit cristaux et un Scatter, une seule difficulté",()=>{
 assert.equal(prism.symbols.filter(s=>s.kind==="gem").length,8);assert.equal(prism.symbols.filter(s=>s.kind==="scatter").length,1);assert.equal(prism.difficulties.length,1);
 const r=new MachineEngine(prism,seededRandom(34)).spin(difficulty,1000n);assert.equal(r.initialGrid!.flat().length,49);assert.equal(r.finalGrid.flat().length,49);
});
test("V3: 4 rejetés, 5 acceptés; diagonale seule rejetée",()=>{
 const g=fixture();for(let i=0;i<4;i++)g[0][i]="ruby";
 // ensure next and below are different
 g[0][4]="sapphire";for(let i=0;i<5;i++)g[1][i]="emerald";g[1][4]="amethyst";
 assert.equal(clusterDetector.find(g,prism,difficulty).some(x=>x.symbol==="ruby"),false);
 g[0][4]="ruby";assert.equal(clusterDetector.find(g,prism,difficulty).some(x=>x.symbol==="ruby"&&x.cells.length>=5),true);
 const d:Grid=Array.from({length:7},(_,r)=>Array.from({length:7},(_,c)=>(r+c)%2?"emerald":"sapphire"));for(let i=0;i<5;i++)d[i][i]="ruby";assert.equal(clusterDetector.find(d,prism,difficulty).some(x=>x.symbol==="ruby"),false);
});
test("V3: groupes simultanés traités haut-gauche, multiplicateur par groupe",()=>{
 const g=fixture();for(let c=0;c<5;c++){g[0][c]="ruby";g[6][c]="sapphire"}
 for(let c=0;c<7;c++){g[1][c]=symbols[2+c%6];g[5][c]=symbols[2+c%6];}g[0][5]="opal";g[6][5]="opal";
 const r=new MachineEngine(prism,seededRandom(21)).spin(difficulty,10000n,false,undefined,g);
 assert.ok(r.frames[0].groups.length>=2);const [a,b]=r.frames[0].groups;
 assert.equal(a.symbol,"ruby");assert.equal(a.multiplierNumerator,"1");assert.equal(b.multiplierNumerator,"2");
 assert.equal(BigInt(a.reward),BigInt(a.base));assert.equal(BigInt(b.reward),2n*BigInt(b.base));
 const m=r.frames.flatMap(f=>f.groups);m.forEach((g,i)=>assert.equal(BigInt(g.multiplierNumerator),1n<<BigInt(i)));
 assert.equal(r.nextMultiplier,String(1n<<BigInt(m.length)));
});
test("V3: gravité expose les identités et origine des nouveaux symboles",()=>{
 const g=fixture(),removed=[{row:4,col:0},{row:6,col:0}];let i=0;const r=gravityPlan(g,removed,()=>["ruby","opal"][i++]);
 assert.equal(r.after[6][0],g[5][0]);assert.equal(r.after[5][0],g[3][0]);assert.equal(r.after[0][0],"ruby");assert.equal(r.after[1][0],"opal");
 const old=r.moves.find(x=>x.id==="initial-3-0")!;assert.equal(old.to.row,5);assert.equal(old.from.row,3);assert.equal(old.fresh,false);
 assert.equal(r.moves.filter(x=>x.fresh).length,2);assert.ok(r.moves.filter(x=>x.fresh).every(x=>x.from.row<0));assert.equal(new Set(r.moves.map(x=>x.id)).size,49);
});
test("V3: cascades successives et BigInt > 2^80 sans Infinity ni plafond",()=>{
 let i=0;const r=spinProgressive(prism,difficulty,100n,seededRandom(3),fixture(),{find(g){if(i++>=90)return [];return [{symbol:g[0][0]==="scatter"?"ruby":g[0][0],cells:[0,1,2,3,4].map(col=>({row:0,col}))}]}});
 assert.equal(r.frames.length,90);assert.equal(r.maxMultiplier,String(1n<<89n));assert.equal(r.nextMultiplier,String(1n<<90n));assert.ok(BigInt(r.reward)>0n);assert.ok(!JSON.stringify(r).includes("Infinity"));
});
test("V3: 0–7+ Scatters, bonus unique, y compris au cours d'un tour gratuit",()=>{
 const expected=[0,0,0,10,15,20,25,30,30];for(let count=0;count<=8;count++){assert.equal(scatterAward(count),expected[count]);const g=fixture();for(let j=0;j<count;j++)g[Math.floor(j/7)][j%7]="scatter";const r=new MachineEngine(prism,seededRandom(3)).spin(difficulty,10000n,true,undefined,g);assert.equal(r.scatters,count);assert.equal(r.freeAwarded,expected[count]);}
});
test("V3: Scatter conservé une seule fois après chute; nouvelles apparitions comptées",()=>{
 const g=fixture();g[0][0]="scatter";g[1][0]="scatter";for(let c=0;c<5;c++)g[6][c]="ruby";const r=new MachineEngine(prism,seededRandom(7)).spin(difficulty,100n,false,undefined,g);
 assert.ok(r.frames.length);assert.equal(r.scatters,r.finalGrid.flat().filter(x=>x==="scatter").length);assert.equal(r.appearances!.scatter,r.scatters);assert.equal(Object.values(r.appearances!).reduce((a,b)=>a+b,0),49+r.fragments);
});
test("V3: reprise des tours gratuits legacy et historique, aucun débit supplémentaire",()=>{
 const old=createProfile("Test","unique",10);old.free={remaining:10,stake:"1000",machine:"nebula-forge",profile:"easy",levels:[[2]]};const migrated=migrateV3(old);
 assert.equal(migrated.free!.remaining,10);assert.equal(migrated.free!.stake,"1000");assert.equal(migrated.free!.machine,prism.id);
 const x=playTurn(migrated,prism,difficulty,100000000n,seededRandom(220),"free1",12);
 assert.equal(x.turn.free,true);assert.equal(x.turn.debit,"0");assert.equal(x.turn.stake,"1000");assert.equal(x.profile.free?.remaining,9+x.turn.result.freeAwarded);assert.equal(BigInt(x.profile.balance)-BigInt(migrated.balance),BigInt(x.turn.result.reward));assertProfile(JSON.parse(JSON.stringify(x.profile)));
});
test("V3: 200 transactions reproductibles, solde exact, statistiques",()=>{
 let p=createProfile("Simulation","sim",1);
 for(let i=0;i<200;i++){const t=playTurn(p,prism,difficulty,100n,seededRandom(i),"t"+i,i+2);assert.equal(BigInt(t.profile.balance),BigInt(p.balance)-BigInt(t.turn.debit)+BigInt(t.turn.result.reward));p=t.profile;assertProfile(p)}
 const s=statistics(p);assert.equal(s.turns,200);assert.equal(s.net,s.paid-s.staked);assert.ok(s.totalAppearances>=49*200);
});
