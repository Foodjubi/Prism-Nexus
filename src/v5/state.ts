import {configOf} from '../v51/config.ts';
import {transaction,duplicate,type Profile} from '../core/profile.ts';
import type {RandomProvider,Grid,GravityMove} from '../engine/types.ts';
import {migrateV4,playV4,type Record4} from '../v4/state.ts';
import type {GameConfig,MachineId} from '../v4/config.ts';
import type {SpinResult} from '../v4/engine.ts';
import {physicalConfigs,isPhysical} from './config.ts';
import {spinPhysical,emptyPositions,type PhysicalSpin,type PhysicalSymbol,type PhysicalGrid,type PhysicalMove} from './cascades.ts';
export type LocalSpinResult=SpinResult&{physical?:PhysicalSpin};
export const symbolCode=(o:PhysicalSymbol)=>o.kind==='ball'?'ball:'+o.value:o.symbol;
export const plainGrid=(g:PhysicalGrid):Grid=>g.map(row=>row.map(symbolCode));
export const moveTile=(m:PhysicalMove,prefix=''):GravityMove=>({id:prefix+m.object.id,symbol:symbolCode(m.object),from:m.from,to:m.to,fresh:m.fresh});
export const physicalTiles=(g:PhysicalGrid,prefix='',fall=false):GravityMove[]=>g.flatMap((row,r)=>row.map((o,col)=>({id:prefix+o.id,symbol:symbolCode(o),from:{row:fall?r-g.length:r,col},to:{row:r,col},fresh:fall})));
export function configForLocal(p:Profile,id:MachineId):GameConfig{
 const ongoing=p.v4?.bonuses[id];if(ongoing)return ongoing.config;
 if(p.offline)return id==='crystal-rush'?p.offline.crystal:p.offline.ocean;
 const active=p.v4?.configs[id];return active&&isPhysical(active)?active:physicalConfigs[id];
}
export function adaptPhysical(x:PhysicalSpin):LocalSpinResult {
 const hit=(g:PhysicalSpin['groups'][number])=>({symbol:g.symbol,cells:g.cells,base:g.base,reward:g.reward,multiplier:g.positionMultiplier});
 return{physical:x,initialGrid:plainGrid(x.initial),finalGrid:plainGrid(x.final),positions:x.positions,frames:x.frames.map(f=>({grid:plainGrid(f.board),after:plainGrid(f.after),moves:f.moves.map(m=>moveTile(m)),groups:f.groups.map(hit),positions:f.positionsBefore,afterPositions:f.positionsAfter,reward:f.reward})),groups:x.groups.map(hit),reward:x.reward,base:x.base,cascadeCount:x.cascadeCount,scatters:x.scatters,freeAwarded:x.freeAwarded,wave:x.waveValues.map(Number),carry:x.carry,multiplier:x.multiplier,maxMultiplier:x.maxMultiplier,appearances:x.appearances};
}
/** Caller commits the returned profile once in the existing serialized local repository. No animation callback can pay again. */
export function playPhysicalLocal(p:Profile,id:MachineId,bet:bigint,rng:RandomProvider,receipt:string,now=Date.now(),fixture?:Grid):{profile:Profile;record:Record4;result:LocalSpinResult}{
 const prior=p.v4?.bonuses[id];if(prior&&!isPhysical(prior.config))return playV4(p,id,bet,rng,receipt,now,fixture?{initial:fixture}:undefined);
 const n=migrateV4(p),v=n.v4!,bonus=v.bonuses[id],free=!!bonus,c=configForLocal(n,id);
 if(!receipt||n.transactions.some(t=>t.id===receipt+'-bet'||t.id===receipt+'-reward'||t.id===receipt+'-spin'||t.id===receipt+'-session'))throw Error('Tour déjà enregistré');
 if(!free&&v.arcade?.config.catalog.find(e=>e.id===id)?.available===false)throw Error('Jeu temporairement indisponible');
 const stake=free?BigInt(bonus.stake):bet;if(stake<=0n||!free&&(stake<BigInt(c.bet.min)||stake>BigInt(c.bet.max)||stake>BigInt(n.balance)))throw Error('Mise hors limites ou solde insuffisant');
 const x=spinPhysical(c,stake,rng,{free,positions:bonus?.positions,carry:bonus?.carry,fixture});const result=adaptPhysical(x);let credited=0n;
 if(!free){transaction(n,'bet',-stake,now,receipt+'-bet',id,receipt);credited=BigInt(x.reward);transaction(n,'win',credited,now,receipt+'-reward',id,receipt);if(x.freeAwarded)v.bonuses[id]={id:receipt,remaining:x.freeAwarded,stake:String(stake),pending:'0',positions:emptyPositions(c),carry:'0',config:duplicate(c),played:0};}
 else{const remaining=bonus.remaining-1+x.freeAwarded,pending=BigInt(bonus.pending)+BigInt(x.reward);transaction(n,'win',0n,now,receipt+'-spin',id,bonus.id);if(remaining>0)v.bonuses[id]={...bonus,remaining,pending:String(pending),positions:x.positions,carry:x.carry,played:bonus.played+1};else{credited=pending;transaction(n,'win',credited,now,bonus.id+'-session',id,bonus.id);delete v.bonuses[id];}}
 const record:Record4={id:receipt,at:now,machine:id,version:c.version,stake:String(stake),debit:free?'0':String(stake),reward:x.reward,credited:String(credited),free,award:x.freeAwarded,scatters:x.scatters,cascadeCount:x.cascadeCount,groups:x.groups.map(g=>({symbol:g.symbol,size:g.size,multiplier:g.positionMultiplier,reward:g.reward})),maxMultiplier:x.maxMultiplier,wave:x.waveValues.map(Number),carry:x.carry,multiplier:x.multiplier,balance:n.balance,finalGrid:plainGrid(x.final),positions:x.positions,physical:{scatterTriggers:x.frames.filter(f=>f.award).flatMap(f=>f.triggerIds),collectedIds:x.collectedIds}};
 const s=v.stats[id];s.turns++;if(free)s.free++;if(BigInt(record.reward)>stake)s.positive++;s.groups+=x.groups.length;s.cascades+=x.cascadeCount;s.maxCascade=Math.max(s.maxCascade,x.cascadeCount);s.scatters+=x.scatters;if(x.freeAwarded)s.bonus++;s.staked=String(BigInt(s.staked)+BigInt(record.debit));s.reward=String(BigInt(s.reward)+BigInt(x.reward));s.credited=String(BigInt(s.credited)+credited);if(BigInt(x.maxMultiplier)>BigInt(s.maxMultiplier))s.maxMultiplier=x.maxMultiplier;
 for(const g of x.groups){s.cells+=g.size;s.maxGroup=Math.max(s.maxGroup,g.size);s.groupsBy[g.symbol]=(s.groupsBy[g.symbol]??0)+1;}for(const [id,count] of Object.entries(x.appearances))s.appearances[id]=(s.appearances[id]??0)+count;
 v.records[id].push(record);v.records[id]=v.records[id].slice(-50);v.profileRevision++;n.xp+=10;return{profile:n,record,result};
}
const DAY=86400000;
export const RESCUE='v5-free-recharge';
export function rescueRemaining(p:Profile,now=Date.now()){const last=p.transactions.filter(t=>t.ref===RESCUE).reduce((max,t)=>Math.max(max,t.at),0);return last?Math.max(0,last+DAY-now):0;}
export function rechargeFree(p:Profile,receipt:string,now=Date.now()){
 if(!receipt||!Number.isSafeInteger(now)||now<0||BigInt(p.balance)>=1000n||rescueRemaining(p,now)>0||p.transactions.some(t=>t.id===receipt))throw Error('Recharge gratuite indisponible');
 const n=migrateV4(p);transaction(n,'daily',100000n,now,receipt,undefined,RESCUE);n.v4!.profileRevision++;return n;
}
