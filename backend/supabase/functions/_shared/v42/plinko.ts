import type {RandomProvider} from "../engine/types.ts";
import {validatePlinko,type PlinkoConfig} from "./config.ts";
export interface PlinkoResult{directions:(0|1)[];slot:number;multiplierBps:number;reward:string;stake:string;net:string}
const MILLION=1000000n;
function ppm(rng:RandomProvider){let count=0;while(count++<10000){const r=rng.next();if(!Number.isFinite(r)||r<0||r>=1)throw Error("RNG invalide");const x=Math.floor(r*4294967296);if(x<4294000000)return x%1000000;}throw Error("RNG indisponible");}
export function plinkoFromPath(c:PlinkoConfig,stake:bigint,directions:(0|1)[]):PlinkoResult{
 validatePlinko(c);if(stake<=0n||directions.length!==c.rows||directions.some(d=>d!==0&&d!==1))throw Error("Trajectoire invalide");
 const slot=directions.reduce<number>((s,d)=>s+d,0),multiplierBps=c.multipliersBps[slot],reward=stake*BigInt(multiplierBps)/10000n;
 return{directions:[...directions],slot,multiplierBps,reward:String(reward),stake:String(stake),net:String(reward-stake)};
}
export function dropPlinko(c:PlinkoConfig,stake:bigint,rng:RandomProvider):PlinkoResult{
 validatePlinko(c);return plinkoFromPath(c,stake,c.rightPpm.map(p=>ppm(rng)<p?1:0));
}
// Exact rational probability of each slot, including asymmetrical row probabilities.
export function distribution(c:PlinkoConfig){validatePlinko(c);let numerators=[1n];for(const p of c.rightPpm){const next=Array(numerators.length+1).fill(0n) as bigint[];for(const [i,n] of numerators.entries()){next[i]+=n*(MILLION-BigInt(p));next[i+1]+=n*BigInt(p);}numerators=next;}return{numerators,denominator:MILLION**BigInt(c.rows)};}
export function plinkoReturn(c:PlinkoConfig){const {numerators,denominator}=distribution(c);return{numerator:numerators.reduce((s,n,i)=>s+n*BigInt(c.multipliersBps[i]),0n),denominator:denominator*10000n};}
// Peg centers and end point share one coordinate system. Each direction advances exactly one row.
export function trajectory(directions:(0|1)[],width:number,height:number){const rows=directions.length,step=width/(rows+1),dy=height/(rows+1);let rights=0;const points=[{x:width/2,y:dy*.22}];for(const [i,d] of directions.entries()){rights+=d;points.push({x:width/2+(rights-(i+1)/2)*step,y:dy*(i+1.25)});}return points;}
export const multiplierText=(bps:number)=>"×"+(bps/10000).toLocaleString("fr-FR",{maximumFractionDigits:4});
