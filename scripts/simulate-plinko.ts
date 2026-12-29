import {defaultArcade} from "../src/v42/config.ts";
import {distribution,dropPlinko,plinkoReturn} from "../src/v42/plinko.ts";
import {seededRandom} from "../src/engine/random.ts";
const n=Number(process.argv[2]??100000),seed=Number(process.argv[3]??20261229);if(!Number.isSafeInteger(n)||n<1||n>10000000)throw Error("Nombre de tours invalide");
const c=defaultArcade.plinko,rng=seededRandom(seed),start=Date.now(),bins=Array(c.rows+1).fill(0) as number[];let reward=0n,positive=0;for(let i=0;i<n;i++){const r=dropPlinko(c,10000n,rng);reward+=BigInt(r.reward);bins[r.slot]++;if(BigInt(r.net)>0n)positive++;}
const d=distribution(c),exact=plinkoReturn(c);console.log(JSON.stringify({version:defaultArcade.version,seed,n,rows:c.rows,observedReturn:Number(reward)/n/10000,positive:positive/n,exactReturn:Number(exact.numerator)/Number(exact.denominator),bins,probabilities:d.numerators.map(x=>Number(x)/Number(d.denominator)),multipliersBps:c.multipliersBps,elapsedMs:Date.now()-start},null,2));
