import {gameIds,machines} from "../src/v4/config.ts";
import {spinV4,blankPositions} from "../src/v4/engine.ts";
import {seededRandom} from "../src/engine/random.ts";
const n=Number(process.argv[2]??100000),seed=Number(process.argv[3]??20261229);
if(!Number.isSafeInteger(n)||n<1||n>10_000_000)throw Error("Nombre de tours invalide");
for(const [i,id] of gameIds.entries()){
 const c=machines[id],rng=seededRandom(seed+i),start=Date.now();let wins=0,positive=0,free=0,bonus=0,maxCascade=0,cascades=0,groups=0,groupCells=0,maxGroup=0,scatters=0,max=0n,maxM=1n,total=0n,sumSquare=0,freeMax=0,loss=0n,losers=0;
 const results:bigint[]=[];const distribution:Record<string,number>={};const appearances:Record<string,number>={};
 const collect=(r:ReturnType<typeof spinV4>)=>{cascades+=r.cascadeCount;maxCascade=Math.max(maxCascade,r.cascadeCount);scatters+=r.scatters;for(const g of r.groups){groups++;groupCells+=g.cells.length;maxGroup=Math.max(maxGroup,g.cells.length);}for(const [k,v] of Object.entries(r.appearances))appearances[k]=(appearances[k]??0)+v;if(BigInt(r.maxMultiplier)>maxM)maxM=BigInt(r.maxMultiplier);};
 for(let j=0;j<n;j++){
  const r=spinV4(c,10000n,rng,{trace:false});collect(r);if(BigInt(r.reward)>0n)wins++;
  let reward=BigInt(r.reward),remaining=r.freeAwarded,positions=blankPositions(c),carry="0",length=0;
  if(remaining)bonus++;
  while(remaining){if(++length>10000)throw Error("Session trop longue : configuration à revoir");const f=spinV4(c,10000n,rng,{free:true,positions,carry,trace:false});collect(f);free++;reward+=BigInt(f.reward);positions=f.positions;carry=f.carry;remaining+=f.freeAwarded-1;}
  freeMax=Math.max(freeMax,length);if(reward>10000n)positive++;if(reward<10000n){loss+=10000n-reward;losers++;}if(reward>max)max=reward;total+=reward;sumSquare+=Number(reward)**2;results.push(reward);
  const bin=reward===0n?"0":reward<10000n?"0–1×":reward<20000n?"1–2×":reward<100000n?"2–10×":reward<1000000n?"10–100×":"100×+";distribution[bin]=(distribution[bin]??0)+1;
 }
 results.sort((a,b)=>a<b?-1:a>b?1:0);
 console.log(JSON.stringify({id,seed:seed+i,paid:n,free,bonusRate:bonus/n,winRate:wins/n,positiveRate:positive/n,returnObserved:Number(total)/n/10000,meanGain:Number(total)/n/100,meanLoss:losers?Number(loss)/losers/100:0,stddevCredits:Math.sqrt(Math.max(0,sumSquare/n-(Number(total)/n)**2))/100,averageCascades:cascades/(n+free),avgGroup:groups?groupCells/groups:0,maxCascade,maxGroup,maxM:String(maxM),maxWin:String(max),freeMax,scatters,appearances,distribution,median:String(results[Math.floor(n*.5)]),p95:String(results[Math.floor(n*.95)]),p99:String(results[Math.floor(n*.99)]),elapsedMs:Date.now()-start}));
}
