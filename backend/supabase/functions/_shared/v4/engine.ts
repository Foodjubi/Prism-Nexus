import type {Grid,Cell,GravityMove,RandomProvider} from "../engine/types.ts";
import {gravityPlan} from "../engine/gravity.ts";
import {lookup,PROBABILITY,type GameConfig} from "./config.ts";
export interface Hit {symbol:string;cells:Cell[];base:string;reward:string;multiplier:string;}
export interface Frame {grid:Grid;after:Grid;moves:GravityMove[];groups:Hit[];positions:string[][];afterPositions:string[][];reward:string;}
export interface SpinResult {
 initialGrid:Grid;finalGrid:Grid;positions:string[][];frames:Frame[];groups:Hit[];
 reward:string;base:string;cascadeCount:number;scatters:number;freeAwarded:number;
 wave:number[];carry:string;multiplier:string;maxMultiplier:string;appearances:Record<string,number>;
}
export type SpinOptions={free?:boolean;positions?:string[][];carry?:string;initial?:Grid;wave?:number[];trace?:boolean;guard?:number;baseOnly?:boolean};
export const blankPositions=(c:GameConfig)=>Array.from({length:c.rows},()=>Array(c.cols).fill("0") as string[]);
const clone=<T>(g:T[][])=>g.map(r=>r.slice());
export function findGroups(g:Grid,c:GameConfig):{symbol:string;cells:Cell[]}[]{
 const out:{symbol:string;cells:Cell[]}[]=[],rows=c.rows,cols=c.cols;
 if(c.detection==="anywhere"){
  const groups=new Map<string,Cell[]>();
  for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){const id=g[r][col];if(id==="scatter")continue;const list=groups.get(id)??[];list.push({row:r,col});groups.set(id,list);}
  for(const [symbol,cells] of groups)if(cells.length>=c.minimum)out.push({symbol,cells});
 }else{
  const seen=new Uint8Array(rows*cols);
  for(let i=0;i<seen.length;i++){if(seen[i])continue;const row=Math.floor(i/cols),col=i%cols,id=g[row][col];seen[i]=1;if(id==="scatter")continue;
   const q=[i];for(let j=0;j<q.length;j++){const v=q[j],r=Math.floor(v/cols),cc=v%cols;for(const n of [r>0?v-cols:-1,r+1<rows?v+cols:-1,cc>0?v-1:-1,cc+1<cols?v+1:-1])if(n>=0&&!seen[n]&&g[Math.floor(n/cols)][n%cols]===id){seen[n]=1;q.push(n);}}
   if(q.length>=c.minimum)out.push({symbol:id,cells:q.map(v=>({row:Math.floor(v/cols),col:v%cols}))});
  }
 }
 return out;
}
// Exact exclusive upper-bound random draw by rejection. Works with crypto and seeded 32-bit providers.
function randomInt(rng:RandomProvider,n:number):number{
 const limit=4294967296-4294967296%n;
 for(let tries=0;tries<100000;tries++){const value=rng.next();if(!Number.isFinite(value)||value<0||value>=1)throw Error("Source aléatoire invalide");const x=Math.floor(value*4294967296);if(x<limit)return x%n;}
 throw Error("Source aléatoire indisponible");
}
function pick<T extends {weight:number}>(arr:T[],rng:RandomProvider):T{let n=randomInt(rng,PROBABILITY);for(const x of arr){n-=x.weight;if(n<0)return x;}throw Error("Poids invalides");}
const max=(a:bigint,b:bigint)=>a>b?a:b;
export function spinV4(c:GameConfig,bet:bigint,rng:RandomProvider,opt:SpinOptions={}):SpinResult {
 if(bet<=0n)throw Error("Mise invalide");
 const {rows,cols}=c,trace=opt.trace!==false,appearances:Record<string,number>={},weights=c.symbols,lookupGem=new Map(weights.map(x=>[x.id,x]));
 const count=(id:string)=>{appearances[id]=(appearances[id]??0)+1;return id;};
 const draw=()=>count(pick(weights,rng).id);
 let grid=opt.initial?clone(opt.initial).map(row=>row.map(count)):Array.from({length:rows},()=>Array.from({length:cols},draw));
 if(grid.length!==rows||grid.some(r=>r.length!==cols||r.some(id=>!lookupGem.has(id))))throw Error("Grille invalide");
 const initialGrid=clone(grid);
 const countScatters=(g:Grid)=>g.reduce((n,row)=>n+row.filter(x=>x==="scatter").length,0);
 let scatters=countScatters(grid);
 let positions=opt.free&&opt.positions?clone(opt.positions):blankPositions(c);
 if(positions.length!==rows||positions.some(r=>r.length!==cols||r.some(x=>!/^\d+$/.test(x))))throw Error("Multiplicateurs invalides");
 const wave=c.id==="abyssal-surge"?(opt.wave??(randomInt(rng,PROBABILITY)<c.wave.chance?Array.from({length:pick(c.wave.counts,rng).value},()=>pick(c.wave.values,rng).value):[])):[];
 if(wave.some(n=>!c.wave.values.some(w=>w.value===n)))throw Error("Vague invalide");
 let carry=opt.free?BigInt(opt.carry??"0"):0n; if(carry<0n)throw Error("Cumul invalide");
 let baseNumerator=0n,reward=0n,maxMultiplier=1n,cascadeCount=0;
 const frames:Frame[]=[],allGroups:Hit[]=[];let ids=grid.map((r,i)=>r.map((_,j)=>"initial-"+i+"-"+j));
 for(;;){
  const groups=findGroups(grid,c);if(!groups.length)break;
  if(cascadeCount>=(opt.guard??10000))throw Error("Limite technique de cascades : aucun débit, aucun résultat partiel.");
  const matched:Hit[]=[],oldPositions=trace?clone(positions):positions;
  let frameReward=0n;
  for(const g of groups){
   const coeff=BigInt(lookup(c.tiers,g.cells.length)),b=bet*BigInt(lookupGem.get(g.symbol)!.baseBps)*coeff;
   // Factors are half units; denominator 20,000 (bps × 2).
   baseNumerator+=b;
   let m=1n;
   if(c.id==="crystal-rush"&&!opt.baseOnly){
    let sum=0n;for(const cell of g.cells){const v=BigInt(positions[cell.row][cell.col]);if(v>1n)sum+=v;}
    m=sum||1n;maxMultiplier=max(maxMultiplier,m);
    for(const cell of g.cells){const v=BigInt(positions[cell.row][cell.col]);let next=v===0n?BigInt(c.position.initial):v*BigInt(c.position.factor);if(c.position.cap!==null&&next>BigInt(c.position.cap))next=BigInt(c.position.cap);positions[cell.row][cell.col]=String(next);maxMultiplier=max(maxMultiplier,next);}
   }
   const paid=b*m/20000n;
   if(c.id==="crystal-rush"&&!opt.baseOnly){reward+=paid;frameReward+=paid;}else frameReward+=b/20000n;
   const hit={...g,base:String(b/20000n),reward:String(paid),multiplier:String(m)};matched.push(hit);allGroups.push(hit);
  }
  const removed=groups.flatMap(g=>g.cells);
  if(trace){
    const plan=gravityPlan(grid,removed,draw,cascadeCount,ids);frames.push({grid,after:plan.after,moves:plan.moves,groups:matched,positions:oldPositions,afterPositions:clone(positions),reward:String(frameReward)});grid=plan.after;ids=plan.ids;
  }else{
    const clear=new Uint8Array(rows*cols);for(const {row,col} of removed)clear[row*cols+col]=1;
    const after=Array.from({length:rows},()=>Array<string>(cols));
    for(let col=0;col<cols;col++){let t=rows-1;for(let row=rows-1;row>=0;row--)if(!clear[row*cols+col])after[t--][col]=grid[row][col];for(let row=0;row<=t;row++)after[row][col]=draw();}
    grid=after;
  }
  scatters=Math.max(scatters,countScatters(grid));
  cascadeCount++;
 }
 if(opt.baseOnly)reward=baseNumerator/20000n;
 let mult=1n;
 if(c.id==="abyssal-surge"&&baseNumerator>0n&&!opt.baseOnly){const added=wave.reduce((s,v)=>s+BigInt(v),0n);mult=(carry+added)||1n;if(opt.free)carry+=added;reward=baseNumerator*mult/20000n;maxMultiplier=max(maxMultiplier,mult);}

 return {initialGrid,finalGrid:grid,positions,frames,groups:allGroups,reward:String(reward),base:String(baseNumerator/20000n),cascadeCount,scatters,freeAwarded:lookup(opt.free?c.bonus.free:c.bonus.paid,scatters),wave,carry:String(carry),multiplier:String(mult),maxMultiplier:String(maxMultiplier),appearances};
}
