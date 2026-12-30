import { findGroups } from '../v4/engine.ts';
import { lookup, PROBABILITY, validateConfig, type GameConfig } from '../v4/config.ts';
import type { Cell, Grid, RandomProvider } from '../engine/types.ts';

/** Physical symbol identities are scoped to a round; the position multiplier belongs to the cell, not to the object. */
export type PhysicalSymbol = Readonly<{ id:string; symbol:string; kind:'gem'|'scatter'|'ball'; value?:string }>;
export type PhysicalGrid = PhysicalSymbol[][];
export type PhysicalMove = {object:PhysicalSymbol;from:Cell;to:Cell;fresh:boolean};
export type WaveDrop = {displaced:PhysicalSymbol;object:PhysicalSymbol;at:Cell};
export type PhysicalGroup = {symbol:string;cells:Cell[];ids:string[];size:number;base:string;positionMultiplier:string;fusionBps:string;reward:string};
export type CascadeFrame = {phase?:'scatter-rest'|'cascade';freshScatterIds?:string[];before:PhysicalGrid;board:PhysicalGrid;after:PhysicalGrid;wave:WaveDrop[];scatterIds:string[];triggerIds:string[];award:number;groups:PhysicalGroup[];collected:{object:PhysicalSymbol;at:Cell}[];positionsBefore:string[][];positionsAfter:string[][];removedIds:string[];moves:PhysicalMove[];reward:string};
export type PhysicalSpin = {initial:PhysicalGrid;final:PhysicalGrid;frames:CascadeFrame[];groups:PhysicalGroup[];positions:string[][];appearances:Record<string,number>;cascadeCount:number;scatters:number;freeAwarded:number;reward:string;base:string;carry:string;multiplier:string;maxMultiplier:string;waveValues:string[];collectedIds:string[]};
export type PhysicalSpinOptions = {free?:boolean;positions?:string[][];carry?:string;fusionBps?:string;/* forced inputs for test harness only; never forwarded by public API */fixture?:Grid;guard?:number;trace?:boolean};
const clone=<T>(g:T[][]):T[][]=>g.map(row=>row.slice());
export const emptyPositions=(c:GameConfig)=>Array.from({length:c.rows},()=>Array<string>(c.cols).fill('0'));
const cells=(g:PhysicalGrid)=>g.flatMap((row,r)=>row.map((object,col)=>({object,row:r,col})));
const max=(a:bigint,b:bigint)=>a>b?a:b;
const natural=(x:string)=>typeof x==='string'&&/^\d+$/.test(x);
export function uniformInt(rng:RandomProvider,n:number):number {
 if(!Number.isSafeInteger(n)||n<1||n>4294967296)throw Error('Invalid random range');
 const limit=4294967296-4294967296%n;
 for(let i=0;i<100000;i++){const u=rng.next();if(!Number.isFinite(u)||u<0||u>=1)throw Error('Invalid random sample');const x=Math.floor(u*4294967296);if(x<limit)return x%n;}
 throw Error('Random provider stalled');
}
function pick<T extends {weight:number}>(items:T[],rng:RandomProvider):T {let x=uniformInt(rng,PROBABILITY);for(const item of items){x-=item.weight;if(x<0)return item;}throw Error('Invalid distribution');}
/** Remove by identity, not by repeated symbol name. Retained objects keep their IDs. */
export function fallPhysical(g:PhysicalGrid,removed:ReadonlySet<string>,draw:()=>PhysicalSymbol) {
 const rows=g.length,cols=g[0].length,after=Array.from({length:rows},()=>Array<PhysicalSymbol>(cols));const moves:PhysicalMove[]=[];
 for(let col=0;col<cols;col++){
  let target=rows-1;
  for(let row=rows-1;row>=0;row--){const object=g[row][col];if(removed.has(object.id))continue;after[target][col]=object;moves.push({object,from:{row,col},to:{row:target,col},fresh:false});target--;}
  const missing=target+1;
  for(let row=0;row<missing;row++){const object=draw();after[row][col]=object;moves.push({object,from:{row:row-missing,col},to:{row,col},fresh:true});}
 }
 return {after,moves};
}
/** One physical engine for Crystal Rush, Ocean Rush and the fourth phase of Fusion. No IO, animation, wallet or personalisation. */
export function spinPhysical(c:GameConfig,stake:bigint,rng:RandomProvider,opt:PhysicalSpinOptions={}):PhysicalSpin {
 validateConfig(c);if(stake<=0n)throw Error('Invalid stake');
 const ocean=c.detection==='anywhere',separated=ocean&&c.version.startsWith('5.1.0-offline-'),trace=opt.trace!==false,free=opt.free===true;
 if(opt.carry!==undefined&&!natural(opt.carry)||opt.fusionBps!==undefined&&!natural(opt.fusionBps))throw Error('Invalid factors');
 const fusion=BigInt(opt.fusionBps??'10000');if(fusion<10000n||ocean&&fusion!==10000n)throw Error('Invalid Fusion factor');
 let carry=free&&ocean?BigInt(opt.carry??'0'):0n;
 const positions=free&&!ocean&&opt.positions?clone(opt.positions):emptyPositions(c);
 if(positions.length!==c.rows||positions.some(row=>row.length!==c.cols||row.some(x=>!natural(x)||BigInt(x)===1n)))throw Error('Invalid position matrix');
 const initialFactor=BigInt(c.position.initial),stepFactor=BigInt(c.position.factor),cap=c.position.cap===null?null:BigInt(c.position.cap);
 if(cap!==null&&positions.some(row=>row.some(x=>BigInt(x)>cap)))throw Error('Invalid position cap');
 const gems=new Map(c.symbols.map(x=>[x.id,x])),appearances:Record<string,number>={};let serial=0;
 function make(symbol:string):PhysicalSymbol {if(!gems.has(symbol))throw Error('Unknown symbol');appearances[symbol]=(appearances[symbol]??0)+1;return {id:'p'+serial++,symbol,kind:symbol==='scatter'?'scatter':'gem'};}
 const draw=()=>make(pick(c.symbols,rng).id);
 if(opt.fixture&&(opt.fixture.length!==c.rows||opt.fixture.some(row=>row.length!==c.cols||row.some(x=>!gems.has(x)))))throw Error('Invalid test grid');
 let grid=opt.fixture?opt.fixture.map(row=>row.map(make)):Array.from({length:c.rows},()=>Array.from({length:c.cols},draw));
 const initial=clone(grid),frames:CascadeFrame[]=[],groups:PhysicalGroup[]=[],collectedIdentities=new Set<string>(),waveValues:string[]=[];
 let freshScatterIds=grid.flat().filter(p=>p.kind==='scatter').map(p=>p.id),pendingWaves=0,eligibleWave=true,scatters=0,freeAwarded=0,cascades=0,base=0n,reward=0n,added=0n,maximum=1n;
 const thresholds=free?c.bonus.free:c.bonus.paid;
 for(let seq=0;;seq++){
  if(seq>=(opt.guard??10000))throw Error('Technical cascade guard; no partial result');
  const before=trace?clone(grid):grid,wave:WaveDrop[]=[];
  const freshScatter=freshScatterIds.length>0;
  if(separated&&freshScatter)pendingWaves++;
  const deposit=ocean&&(separated?!freshScatter&&(pendingWaves>0||eligibleWave&&uniformInt(rng,PROBABILITY)<c.wave.chance):freshScatter);
  if(deposit){
   if(separated&&pendingWaves>0)pendingWaves--;
   const eligible=cells(grid).filter(x=>x.object.kind==='gem');const count=Math.min(eligible.length,pick(c.wave.counts,rng).value);
   for(let i=0;i<count;i++){const n=uniformInt(rng,eligible.length),{row,col,object:displaced}=eligible.splice(n,1)[0];const value=String(pick(c.wave.values,rng).value);const obj:PhysicalSymbol={id:'p'+serial++,symbol:'multiplier-ball',kind:'ball',value};grid[row][col]=obj;wave.push({at:{row,col},object:obj,displaced});waveValues.push(value);}
  }
  const list=cells(grid),scatterObjects=list.filter(x=>x.object.kind==='scatter'),scatterIds=scatterObjects.map(x=>x.object.id);
  scatters=Math.max(scatters,scatterIds.length);
  const award=freeAwarded?0:lookup(thresholds,scatterIds.length);if(award)freeAwarded=award;
  const triggerIds=award?scatterIds:[];
  const removed=new Set(triggerIds),beforePositions=trace?clone(positions):positions;
  const symbolGrid=grid.map(row=>row.map(o=>o.kind==='ball'?'scatter':o.symbol));
  const found=findGroups(symbolGrid,c).filter(g=>gems.has(g.symbol)&&g.symbol!=='scatter');
  if(ocean)found.sort((a,b)=>b.cells.length-a.cells.length||gems.get(a.symbol)!.weight-gems.get(b.symbol)!.weight||a.cells[0].row-b.cells[0].row||a.cells[0].col-b.cells[0].col);
  else found.sort((a,b)=>a.cells[0].row-b.cells[0].row||a.cells[0].col-b.cells[0].col);
  let frameReward=0n;const hits:PhysicalGroup[]=[];
  if(found.length)cascades++;
  for(const g of found){
   const ids=g.cells.map(({row,col})=>grid[row][col].id);for(const id of ids){if(removed.has(id))throw Error('Overlapping groups');removed.add(id);}
   const numerator=stake*BigInt(gems.get(g.symbol)!.baseBps)*BigInt(lookup(c.tiers,g.cells.length));base+=numerator;
   let multiplier=1n;
   if(!ocean){let sum=0n;for(const {row,col} of g.cells){const old=BigInt(positions[row][col]);let next=old===0n?initialFactor:old*stepFactor;if(cap!==null&&next>cap)next=cap;positions[row][col]=String(next);sum+=next;maximum=max(maximum,next);}multiplier=sum||1n;maximum=max(maximum,multiplier);}
   const paid=numerator*multiplier*fusion/200000000n; // exact cent units, one rounding after all factors
   frameReward+=paid;if(!ocean)reward+=paid;
   const hit={symbol:g.symbol,cells:g.cells,ids,size:g.cells.length,base:String(numerator/20000n),positionMultiplier:String(multiplier),fusionBps:String(fusion),reward:String(paid)};hits.push(hit);groups.push(hit);
  }
  const collected:CollectedBall[]=[];
  if(ocean){for(const {object,row,col} of list){if(object.kind!=='ball')continue;if(collectedIdentities.has(object.id))throw Error('Ball already collected');collectedIdentities.add(object.id);added+=BigInt(object.value!);removed.add(object.id);collected.push({object,at:{row,col}});}}
  if(!removed.size){
   if(separated&&pendingWaves>0){
    // Visible rest: no objects generated or removed. A later wave owns its own drop sequence.
    if(trace)frames.push({phase:'scatter-rest',freshScatterIds:[...freshScatterIds],before,board:clone(grid),after:clone(grid),wave:[],scatterIds,triggerIds:[],award:0,groups:[],collected:[],positionsBefore:beforePositions,positionsAfter:clone(positions),removedIds:[],moves:[],reward:'0'});
    freshScatterIds=[];eligibleWave=false;continue;
   }
   break;
  }
  const board=trace?clone(grid):grid;const plan=fallPhysical(grid,removed,draw);
  const appeared=[...freshScatterIds];freshScatterIds=plan.moves.filter(m=>m.fresh&&m.object.kind==='scatter').map(m=>m.object.id);eligibleWave=found.length>0||triggerIds.length>0;
  if(trace)frames.push({phase:'cascade',freshScatterIds:appeared,before,board,after:plan.after,wave,scatterIds,triggerIds,award,groups:hits,collected,positionsBefore:beforePositions,positionsAfter:clone(positions),removedIds:[...removed],moves:plan.moves,reward:String(frameReward)});
  grid=plan.after;
 }
 if(ocean&&base>0n){const m=carry+added||1n;reward=base*m/20000n;maximum=max(maximum,m);if(free)carry+=added;}
 return {initial,final:grid,frames,groups,positions,appearances,cascadeCount:cascades,scatters,freeAwarded,reward:String(reward),base:String(base/20000n),carry:String(carry),multiplier:ocean?String(base>0n?((free?carry:added)||1n):1n):'1',maxMultiplier:String(maximum),waveValues,collectedIds:[...collectedIdentities]};
}
type CollectedBall={object:PhysicalSymbol;at:Cell};
