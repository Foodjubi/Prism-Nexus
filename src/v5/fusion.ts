import {duplicate,transaction,type Profile} from '../core/profile.ts';
import type {RandomProvider,Grid} from '../engine/types.ts';
import {migrateV4,emptyStat,type Record4,type Bonus4,type Stat4} from '../v4/state.ts';
import {emptyPositions,spinPhysical} from './cascades.ts';
import {fusionPhysicalConfig,drawFusion,fusionSum,isPhysical} from './config.ts';
import {adaptPhysical,plainGrid,type LocalSpinResult} from './state.ts';
export type FusionRecord=Record4&{fusionFactors:number[];fusionBps:string};
export type FusionState={records:FusionRecord[];stats:Stat4;bonus?:Bonus4};
export const emptyFusion=():FusionState=>({records:[],stats:emptyStat()});
export const fusionFor=(p:Profile)=>p.v4?.arcade?.fusionV5??emptyFusion();
export function playFusionLocal(p:Profile,bet:bigint,rng:RandomProvider,id:string,now=Date.now(),fixture?:Grid):{profile:Profile;record:FusionRecord;result:LocalSpinResult}{
 const n=migrateV4(p),v=n.v4!,a=v.arcade!,f=a.fusionV5??=emptyFusion(),bonus=f.bonus,free=!!bonus,c=bonus?.config??fusionPhysicalConfig;
 if(!id||n.transactions.some(t=>t.id===id+'-bet'||t.id===id+'-reward'||t.id===id+'-spin'||t.id===id+'-session'))throw Error('Tour déjà enregistré');
 if(!free&&!a.config.catalog.find(x=>x.id==='prism-fusion')?.available)throw Error('Jeu indisponible');
 const stake=free?BigInt(bonus.stake):bet;if(stake<=0n||!free&&(stake<BigInt(c.bet.min)||stake>BigInt(c.bet.max)||stake>BigInt(n.balance)))throw Error('Mise invalide');
 const factors=drawFusion(rng),factor=fusionSum(factors),x=spinPhysical(c,stake,rng,{free,positions:bonus?.positions,fusionBps:String(factor),fixture});let credited=0n;
 if(!free){transaction(n,'bet',-stake,now,id+'-bet','prism-fusion',id);credited=BigInt(x.reward);transaction(n,'win',credited,now,id+'-reward','prism-fusion',id);if(x.freeAwarded)f.bonus={id,remaining:x.freeAwarded,stake:String(stake),pending:'0',positions:emptyPositions(c),carry:'0',config:duplicate(c),played:0};}
 else{const remaining=bonus.remaining-1+x.freeAwarded,pending=BigInt(bonus.pending)+BigInt(x.reward);transaction(n,'win',0n,now,id+'-spin','prism-fusion',bonus.id);if(remaining>0)f.bonus={...bonus,remaining,pending:String(pending),positions:x.positions,played:bonus.played+1};else{credited=pending;transaction(n,'win',credited,now,bonus.id+'-session','prism-fusion',bonus.id);delete f.bonus;}}
 const record:FusionRecord={id,at:now,machine:'crystal-rush',version:c.version+'-fusion',stake:String(stake),debit:free?'0':String(stake),reward:x.reward,credited:String(credited),free,award:x.freeAwarded,scatters:x.scatters,cascadeCount:x.cascadeCount,groups:x.groups.map(g=>({symbol:g.symbol,size:g.size,multiplier:g.positionMultiplier,reward:g.reward})),maxMultiplier:x.maxMultiplier,wave:[],carry:'0',multiplier:'1',balance:n.balance,finalGrid:plainGrid(x.final),positions:x.positions,physical:{scatterTriggers:x.frames.filter(fr=>fr.award).flatMap(fr=>fr.triggerIds),collectedIds:[]},fusionFactors:factors,fusionBps:String(factor)};
 f.records.push(record);f.records=f.records.slice(-50);const s=f.stats;s.turns++;if(free)s.free++;if(BigInt(x.reward)>stake)s.positive++;s.groups+=x.groups.length;s.cascades+=x.cascadeCount;s.maxCascade=Math.max(s.maxCascade,x.cascadeCount);s.scatters+=x.scatters;if(x.freeAwarded)s.bonus++;s.staked=String(BigInt(s.staked)+BigInt(record.debit));s.reward=String(BigInt(s.reward)+BigInt(record.reward));s.credited=String(BigInt(s.credited)+credited);if(BigInt(s.maxMultiplier)<BigInt(x.maxMultiplier))s.maxMultiplier=x.maxMultiplier;
 for(const g of x.groups){s.cells+=g.size;s.maxGroup=Math.max(s.maxGroup,g.size);s.groupsBy[g.symbol]=(s.groupsBy[g.symbol]??0)+1;}for(const [id,count] of Object.entries(x.appearances))s.appearances[id]=(s.appearances[id]??0)+count;
 v.profileRevision++;n.xp+=10;return{profile:n,record,result:adaptPhysical(x)};
}
export function assertFusion(p:Profile,f:FusionState){const tx=new Map(p.transactions.map(t=>[t.id,t])),amt=(s:string)=>typeof s==='string'&&/^\d+$/.test(s);if(!f||!Array.isArray(f.records)||f.records.length>50||new Set(f.records.map(r=>r.id)).size!==f.records.length||!f.stats||!Number.isSafeInteger(f.stats.turns)||f.stats.turns<f.records.length||![f.stats.reward,f.stats.staked,f.stats.credited].every(amt))throw Error('Historique Fusion V5 invalide');for(const r of f.records){if(String(fusionSum(r.fusionFactors))!==r.fusionBps||!amt(r.stake)||!amt(r.reward)||!amt(r.credited)||r.groups.reduce((s,g)=>s+BigInt(g.reward),0n)!==BigInt(r.reward)||r.free&&(!tx.has(r.id+'-spin')||r.debit!=='0')||!r.free&&(tx.get(r.id+'-bet')?.amount!==String(-BigInt(r.stake))||tx.get(r.id+'-reward')?.amount!==r.reward||r.credited!==r.reward))throw Error('Reçu Fusion V5 invalide');}
 if(f.bonus){const b=f.bonus;if(!isPhysical(b.config)||!Number.isSafeInteger(b.remaining)||b.remaining<1||!amt(b.stake)||!amt(b.pending)||tx.has(b.id+'-session')||!tx.has(b.id+'-bet')||b.positions.length!==b.config.rows||b.positions.some(row=>row.length!==b.config.cols||row.some(x=>!amt(x))))throw Error('Bonus Fusion invalide');}
}
