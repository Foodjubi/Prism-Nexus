import {seededRandom} from '../src/engine/random.ts';
import {spinPhysical,emptyPositions} from '../src/v5/cascades.ts';
import {drawFusion,fusionSum} from '../src/v5/config.ts';
import {defaultOffline} from '../src/v51/config.ts';
const offline=defaultOffline();
const n=Number(process.argv[2]??100000),seed=Number(process.argv[3]??20261230);if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(seed))throw Error('Count/seed');
const stake=10000n;
for(const [i,id] of ['crystal-rush','crystal-fusion','ocean-rush'].entries()){
 const fusion=id==='crystal-fusion';const c=fusion?offline.fusion:id==='crystal-rush'?offline.crystal:offline.ocean;const rng=seededRandom(seed+i),start=Date.now();let waves=0,scatterSpins=0,total=0n,free=0,bonuses=0,positive=0,maximum=0n,cascades=0,aborts=0;
 for(let j=0;j<n;j++){
  let paid=0n;try{const first=spinPhysical(c,stake,rng,{trace:false,fusionBps:fusion?String(fusionSum(drawFusion(rng))):undefined});waves+=first.waveValues.length; if(first.scatters)scatterSpins++;paid+=BigInt(first.reward);cascades+=first.cascadeCount;if(first.freeAwarded)bonuses++;
   let remaining=first.freeAwarded,carry='0',positions=emptyPositions(c),played=0;
   while(remaining>0){if(++played>10000)throw Error('Free session guard');const f=spinPhysical(c,stake,rng,{free:true,positions,carry,trace:false,fusionBps:fusion?String(fusionSum(drawFusion(rng))):undefined});remaining+=f.freeAwarded-1;paid+=BigInt(f.reward);positions=f.positions;carry=f.carry;free++;cascades+=f.cascadeCount;}
  }catch(e){aborts++;console.error(id,j,String(e));continue;}total+=paid;if(paid>stake)positive++;if(paid>maximum)maximum=paid;
 }
 console.log(JSON.stringify({id,seed:seed+i,paid:n,aborts,free,bonusRate:bonuses/n,positive:positive/(n-aborts),returnObserved:Number(total)/Number(stake)/(n-aborts),maxRewardCents:String(maximum),paidWaves: waves,paidScatterSpins:scatterSpins,cascades,elapsedMs:Date.now()-start}));
}
