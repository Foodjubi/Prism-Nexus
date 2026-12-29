import {gravityPlan} from "./gravity.ts";
import type {Cell,Grid,GravityMove,MachineConfig,DifficultyProfile,RandomProvider,TurnResult,GroupResult,WinDetectionStrategy,PayoutStrategy} from "./types.ts";
import {weighted} from "./random.ts";
import {clusterDetector} from "./clusters.ts";
import {payout} from "./strategies.ts";
const key=(r:number,c:number)=>r+","+c;
export const scatterCount=(grid:Grid,config:MachineConfig)=>grid.flat().filter(id=>config.symbols.find(s=>s.id===id)?.kind==="scatter").length;
export function scatterAward(count:number, table:Record<string,number>={"3":10,"4":15,"5":20,"6":25,"7":30}):number{
 const threshold=Object.keys(table).map(Number).filter(x=>x<=count).sort((a,b)=>b-a)[0];
 return threshold===undefined?0:table[String(threshold)];
}
export {gravityPlan} from "./gravity.ts";
const zeros=(rows:number,cols:number)=>Array.from({length:rows},()=>Array(cols).fill(0));
export function spinProgressive(config:MachineConfig,profile:DifficultyProfile,bet:bigint,rng:RandomProvider,initial?:Grid,detection:WinDetectionStrategy=clusterDetector,pay:PayoutStrategy=payout,free=false):TurnResult{
 const {rows,cols}=profile.grid, appearances:Record<string,number>={};
 const count=(s:string)=>{appearances[s]=(appearances[s]??0)+1;return s;};
 const draw=()=>count(weighted(config.symbols,s=>profile.weights[s.id]??s.weight,rng).id);
 let grid=initial?initial.map(r=>r.map(count)):Array.from({length:rows},()=>Array.from({length:cols},draw));
 if(grid.length!==rows||grid.some(r=>r.length!==cols||r.some(s=>!config.symbols.some(d=>d.id===s))))throw Error("Plateau invalide");
 const initialGrid=grid.map(r=>r.slice()),frames:TurnResult["frames"]=[];
 let ids=grid.map((r,i)=>r.map((_,j)=>"initial-"+i+"-"+j)), mult=1n, reward=0n, max=1n, fragments=0;
 while(true){
  // Earliest top-left cell first, then symbol id. No overlapping groups.
  const groups=detection.find(grid,config,profile).sort((a,b)=>Math.min(...a.cells.map(c=>c.row*cols+c.col))-Math.min(...b.cells.map(c=>c.row*cols+c.col))||a.symbol.localeCompare(b.symbol));
  if(!groups.length)break;
  // Resource guard cancels the entire computation (no debit/credit), never truncates a payout.
  if(frames.length>=config.maxCascades)throw Error("Limite technique de calcul atteinte : tour annulé sans débit.");
  const matched:GroupResult[]=groups.map(g=>{
   const symbol=config.symbols.find(s=>s.id===g.symbol)!,m=mult;max=m;mult*=2n;
   const base=pay.calculate(bet,symbol,g.cells.length,profile,{num:1n,den:1n}),r=pay.calculate(bet,symbol,g.cells.length,profile,{num:m,den:1n});
   reward+=r;
   return {...g,base:String(base),reward:String(r),multiplierNumerator:String(m),multiplierDenominator:"1",multipliers:[]};
  });
  const removed=matched.flatMap(g=>g.cells);fragments+=removed.length;
  const next=gravityPlan(grid,removed,draw,frames.length,ids);
  frames.push({grid,levels:zeros(rows,cols),groups:matched,reward:String(matched.reduce((a,g)=>a+BigInt(g.reward),0n)),moves:next.moves,after:next.after,multiplierAfter:String(mult)});
  grid=next.after;ids=next.ids;
 }
 // Scatter cells never get destroyed. Count unique symbols exactly once after the last cascade.
 const scatters=scatterCount(grid,config);
 return {initialGrid,frames,finalGrid:grid,finalLevels:zeros(rows,cols),reward:String(reward),freeAwarded:free&&!config.bonus.retrigger?0:scatterAward(scatters,config.scatterAwards),fragments,scatters,maxMultiplier:String(max),nextMultiplier:String(mult),appearances};
}
