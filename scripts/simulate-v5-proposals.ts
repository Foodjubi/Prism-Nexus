/**
 * Isolated numerical proposal, not runtime code. No profile, network or wallet.
 * Reproducible sample of V5 alternatives; no configuration is published.
 */
import {crystal,abyss,lookup,type GameConfig} from "../src/v4/config.ts";
import {findGroups} from "../src/v4/engine.ts";
import {seededRandom} from "../src/engine/random.ts";
import type {RandomProvider,Grid,Cell} from "../src/engine/types.ts";
const n=Number(process.argv[2]??100000),seed=Number(process.argv[3]??20261230);
if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(seed))throw Error("Invalid count or seed");
const adjusted=process.argv.includes("--adjusted");
const stake=10000n;
function int(r:RandomProvider,n:number){const lim=4294967296-4294967296%n;for(;;){const x=Math.floor(r.next()*4294967296);if(x<lim)return x%n;}}
function pick<T extends{weight:number}>(arr:T[],r:RandomProvider):T{let k=int(r,1e6);for(const x of arr){k-=x.weight;if(k<0)return x;}throw Error("weights");}
const bounds=(g:Grid)=>g.flatMap((row,r)=>row.map((id,c)=>({id,row:r,col:c})));
const modes=["crystal-before","crystal-after","fusion-before","fusion-after","ocean-physical"] as const;
type Mode=typeof modes[number];
function spin(mode:Mode,conf:GameConfig,rng:RandomProvider,free:boolean,positions:bigint[][],carry:bigint,scale:number){
 const ocean=mode==="ocean-physical",fusion=mode.startsWith("fusion"),after=mode.endsWith("after");
 const factor=fusion?Array.from({length:3},()=>pick([{v:0,weight:600000},{v:15000,weight:200000},{v:20000,weight:100000},{v:40000,weight:100000}],rng).v).reduce((a,b)=>a+b,0)||10000:10000;
 const draw=()=>pick(conf.symbols,rng).id;
 let g:Grid=Array.from({length:conf.rows},()=>Array.from({length:conf.cols},draw));
 let freshScatter=g.flat().includes("scatter");let maxScatters=0,award=0,seq=0,cascades=0,waves=0,balls=0,base=0n,pay=0n,added=0n;const present=new Map<string,bigint>(),gm=new Map(conf.symbols.map(x=>[x.id,x]));
 const bonus=free?(ocean?conf.bonus.free:conf.bonus.paid):conf.bonus.paid;
 for(;;){
   if(++seq>1000)throw Error("Draft simulation guard hit; configuration is not safe");
   let cells=bounds(g),sc=cells.filter(x=>x.id==="scatter");maxScatters=Math.max(maxScatters,sc.length);
   if(ocean&&freshScatter){
     waves++;
     const available=cells.filter(x=>x.id!=="scatter"&&!x.id.startsWith("ball-"));
     const count=Math.min(available.length,pick(conf.wave.counts,rng).value);
     for(let i=0;i<count;i++){const j=int(rng,available.length),{row,col}=available.splice(j,1)[0];const id="ball-"+seq+"-"+i;const v=BigInt(pick(conf.wave.values,rng).value);g[row][col]=id;present.set(id,v);balls++;}
     cells=bounds(g);
   }
   const remove:Cell[]=[];
   if(!award){award=lookup(bonus,sc.length);if(award)remove.push(...sc);}
   const groups=findGroups(g,conf).filter(x=>gm.has(x.symbol)&&x.symbol!=="scatter");
   if(ocean)groups.sort((a,b)=>b.cells.length-a.cells.length||gm.get(a.symbol)!.weight-gm.get(b.symbol)!.weight);
   if(groups.length)cascades++;
   for(const hit of groups){
     const coeff=BigInt(lookup(conf.tiers,hit.cells.length));
     const bps=BigInt(Math.max(1,Math.round(gm.get(hit.symbol)!.baseBps*scale)));
     const b=stake*bps*coeff;
     base+=b;
     if(!ocean){
       const inc=()=>{for(const {row,col} of hit.cells)positions[row][col]=positions[row][col]===0n?2n:positions[row][col]*2n;};
       if(after)inc();
       const m=hit.cells.reduce((s,{row,col})=>s+positions[row][col],0n)||1n;
       if(!after)inc();
       pay+=b*m*BigInt(factor)/200000000n;
     }
     remove.push(...hit.cells);
   }
   if(ocean){for(const x of cells){const value=present.get(x.id);if(value!==undefined){added+=value;present.delete(x.id);remove.push(x);}}}
   if(!remove.length)break;
   const gone=new Set(remove.map(c=>c.row*conf.cols+c.col));freshScatter=false;
   const next=Array.from({length:conf.rows},()=>Array<string>(conf.cols));
   for(let col=0;col<conf.cols;col++){let t=conf.rows-1;for(let row=conf.rows-1;row>=0;row--)if(!gone.has(row*conf.cols+col))next[t--][col]=g[row][col];for(let row=0;row<=t;row++){const id=draw();next[row][col]=id;if(id==="scatter")freshScatter=true;}}
   g=next;
 }
 if(ocean&&base>0n){const m=carry+added||1n;pay=base*m/20000n;if(free)carry+=added;}
 return{pay,award,cascades,scatters:maxScatters,carry,waves,balls};
}
function sim(mode:Mode,scale:number,index:number){
 const conf=mode==="ocean-physical"?abyss:crystal,rng=seededRandom(seed+index);
 const start=Date.now();let total=0n,sessions=0,free=0,wins=0,cascades=0,waves=0,balls=0,max=0n,maxFree=0,aborts=0;
 const blank=()=>Array.from({length:conf.rows},()=>Array<bigint>(conf.cols).fill(0n));
 for(let j=0;j<n;j++){
   let pos=blank(),carry=0n,acc=0n,remaining=0,played=0;
   try{const r=spin(mode,conf,rng,false,pos,0n,scale);acc=r.pay;remaining=r.award;cascades+=r.cascades;waves+=r.waves;balls+=r.balls;if(remaining)sessions++;
     pos=blank();
     while(remaining){if(++played>10000)throw Error("too many free spins");const f=spin(mode,conf,rng,true,pos,carry,scale);remaining+=f.award-1;acc+=f.pay;carry=f.carry;free++;cascades+=f.cascades;waves+=f.waves;balls+=f.balls;}
   }catch{aborts++;continue;}
   maxFree=Math.max(maxFree,played);total+=acc;if(acc>stake)wins++;if(acc>max)max=acc;
 }
 const denom=n-aborts,ret=Number(total)/Number(stake)/denom;
 console.log(JSON.stringify({mode,scale,seed:seed+index,paid:n,aborts,free,bonusRate:sessions/n,positive:wins/denom,returnObserved:ret,averageCascades:cascades/(n+free),waves,balls,maxRewardCredits:String(max/100n),maxFree,elapsedMs:Date.now()-start}));
}
const scales=[1,.145,.3,.069,.18];
for(const [i,mode] of modes.entries())sim(mode,adjusted?scales[i]:1,i);
// The following discrete models are only proposals.
const targets=[100,150,200,500,1000,2500,5000];for(const [i,id] of ["sky-flight","rocket-rise"].entries()){
 const rng=seededRandom(seed+100+i),surv=targets.map(x=>Math.floor(850000*100/x)),counts=targets.map(()=>0);
 for(let j=0;j<n;j++){const v=int(rng,1e6);for(let k=0;k<targets.length;k++)if(v<surv[k])counts[k]++}
 console.log(JSON.stringify({id,model:"same drawn threshold; 15% instant end, p(reach x)=floor(0.85/x × 1e6)/1e6, automatic settlement at x50 if reached",seed:seed+100+i,n,cashout:targets.map((x,i)=>({x:x/100,theoretical:surv[i]/1e6,observed:counts[i]/n,observedReturn:counts[i]/n*x/100}))}));
}
const rng=seededRandom(seed+120);let ok=0;for(let i=0;i<n;i++){let success=true;for(let j=0;j<10;j++)if(int(rng,1e6)>=780000){success=false;break;}if(success)ok++}
console.log(JSON.stringify({id:"crazy-chicken",n,steps:10,stageSuccess:.78,reward:10,theoretical:.78**10*10,success:ok/n,observedReturn:ok/n*10,seed:seed+120}));
const vals=adjusted?[25,8,3,1.6,.9,.45,.3,.45,.9,1.6,3,8,25]:[30,10,5,2,1.2,.6,.4,.6,1.2,2,5,10,30];for(const rows of [12,16]){const v=rows===12?vals:[50,15,7,3,1.7,1.2,.8,.55,.4,.55,.8,1.2,1.7,3,7,15,50],rng=seededRandom(seed+130+rows),bins=Array(rows+1).fill(0);let ret=0;for(let j=0;j<n;j++){let slot=0;for(let k=0;k<rows;k++)if(int(rng,2))slot++;bins[slot]++;ret+=v[slot];}let comb=1,exact=0;for(let j=0;j<=rows;j++){exact+=comb/(2**rows)*v[j];comb=comb*(rows-j)/(j+1);}console.log(JSON.stringify({id:"plinko",rows,n,values:v,observedReturn:ret/n,exactReturn:exact,bins,seed:seed+130+rows}));}
