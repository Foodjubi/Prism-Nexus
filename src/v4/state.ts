import {upgradeArcade} from "../v42/config.ts";
import {newExpansion} from "../v43/state.ts";
import {newArcade,assertArcade,type Arcade42} from "../v42/state.ts";
import type {Profile} from "../core/profile.ts";
import {createProfile, duplicate,transaction} from "../core/profile.ts";
import type {Grid,RandomProvider} from "../engine/types.ts";
import {machines,gameIds,validateConfig,type GameConfig,type MachineId} from "./config.ts";
import {blankPositions,spinV4,type SpinResult} from "./engine.ts";
export interface Record4 {
 id:string;at:number;machine:MachineId;version:string;stake:string;debit:string;reward:string;credited:string;
 free:boolean;award:number;scatters:number;cascadeCount:number;groups:{symbol:string;size:number;multiplier:string;reward:string}[];
 maxMultiplier:string;wave:number[];carry:string;multiplier:string;balance:string;finalGrid:Grid;positions:string[][];physical?:{scatterTriggers:string[];collectedIds:string[]};
}
export interface Bonus4 {id:string;remaining:number;stake:string;pending:string;positions:string[][];carry:string;config:GameConfig;played:number;fusionDistribution?:{bps:number;weight:number}[];}
export interface Stat4 {
 turns:number;free:number;positive:number;groups:number;cells:number;cascades:number;maxCascade:number;maxGroup:number;
 maxMultiplier:string;bonus:number;scatters:number;staked:string;reward:string;credited:string;
 appearances:Record<string,number>;groupsBy:Record<string,number>;
}
export interface Wheel4 {id:string;at:number;sector:string;reward:string;cosmetic?:string;}
export interface V4State {
 schema:4;arcade?:Arcade42;records:Record<MachineId,Record4[]>;stats:Record<MachineId,Stat4>;
 bonuses:Partial<Record<MachineId,Bonus4>>;wheel:Wheel4[];configs:Partial<Record<MachineId,GameConfig>>;
 nicknameAt:number;publicProfile:boolean;profileRevision:number;
}
export const emptyStat=():Stat4=>({turns:0,free:0,positive:0,groups:0,cells:0,cascades:0,maxCascade:0,maxGroup:0,maxMultiplier:"1",bonus:0,scatters:0,staked:"0",reward:"0",credited:"0",appearances:{},groupsBy:{}});
export const newState=():V4State=>({schema:4,arcade:newArcade(),records:{"crystal-rush":[],"abyssal-surge":[]},stats:{"crystal-rush":emptyStat(),"abyssal-surge":emptyStat()},bonuses:{},wheel:[],configs:{},nicknameAt:0,publicProfile:false,profileRevision:0});
export function migrateV4(p:Profile):Profile { const next=duplicate(p);next.v4??=newState();next.v4.arcade??=newArcade();next.v4.arcade.config=upgradeArcade(next.v4.arcade.config);next.v4.arcade.expansion??=newExpansion();return next; }
export function createV4Profile(n:string,id:string,now=Date.now()):Profile{
 const p=createProfile(n,id,now);p.balance="1000000";p.transactions[0].amount=p.balance;p.transactions[0].balance=p.balance;p.v4=newState();return p;
}
export function configFor(p:Profile,id:MachineId):GameConfig {return p.v4?.bonuses[id]?.config??p.v4?.configs[id]??machines[id];}
export const wheelSectors=[
 {id:"w1",label:"5 000",weight:35,reward:"500000"},{id:"w2",label:"7 500",weight:24,reward:"750000"},
 {id:"w3",label:"10 000",weight:18,reward:"1000000"},{id:"w4",label:"15 000",weight:10,reward:"1500000"},
 {id:"w5",label:"25 000",weight:6,reward:"2500000"},{id:"w6",label:"50 000",weight:4,reward:"5000000"},
 {id:"w7",label:"100 000",weight:2,reward:"10000000"},{id:"w8",label:"Aura",weight:1,reward:"0",cosmetic:"aura"},
] as const;
export type WheelSector=(typeof wheelSectors[number])|import("../v51/config.ts").LocalWheelSector;
export const wheelFor=(p:Profile):readonly WheelSector[]=>p.offline?.wheel??wheelSectors;
export const DAY=86400000;
export function lastWheel(p:Profile){return Math.max(p.daily.at(-1)?.at??0,p.v4?.wheel.at(-1)?.at??0);}
export function wheelRemaining(p:Profile,now=Date.now()){const last=lastWheel(p);return last?Math.max(0,last+DAY-now):0;}
export function spinWheel(p:Profile,rng:RandomProvider,id:string,now=Date.now()){
 const n=migrateV4(p),v=n.v4!;if(n.transactions.some(t=>t.id===id)||wheelRemaining(n,now)>0)throw Error("Roue indisponible");
 const sectors=wheelFor(n);let r=rng.next()*100,sector:WheelSector=sectors[sectors.length-1];
 for(const s of sectors){r-=s.weight;if(r<0){sector=s;break;}}
 let reward=sector.reward as string,cosmetic:string|undefined;
 if("cosmetic" in sector&&sector.cosmetic){if(n.inventory.includes(sector.cosmetic))reward="500000";else{n.inventory.push(sector.cosmetic);cosmetic=sector.cosmetic;}}
 transaction(n,"daily",BigInt(reward),now,id,undefined,"v4-wheel");
 const rec:Wheel4={id,at:now,sector:sector.id,reward,cosmetic};v.wheel.push(rec);v.wheel=v.wheel.slice(-50);v.profileRevision++;
 return {profile:n,sector,record:rec};
}
export function playV4(p:Profile,m:MachineId,bet:bigint,rng:RandomProvider,id:string,now=Date.now(),fixture?:{initial:Grid;wave?:number[]}):{profile:Profile;record:Record4;result:SpinResult}{
 const n=migrateV4(p),v=n.v4!,bonus=v.bonuses[m],free=!!bonus,conf=configFor(n,m);
 if(!id||n.transactions.some(t=>t.id===id+"-spin"||t.id===id+"-bet"||t.id===id+"-reward"))throw Error("Tour déjà enregistré");
 if(!free&&v.arcade?.config.catalog.find(e=>e.id===m)?.available===false)throw Error("Machine temporairement indisponible");
 const stake=free?BigInt(bonus.stake):bet;
 if(!free&&(stake<BigInt(conf.bet.min)||stake>BigInt(conf.bet.max)||stake>BigInt(n.balance)))throw Error("Mise hors limites ou solde insuffisant");
 const r=spinV4(conf,stake,rng,{free,positions:bonus?.positions,carry:bonus?.carry,initial:fixture?.initial,wave:fixture?.wave});
 let credited=0n;
 if(!free){
  transaction(n,"bet",-stake,now,id+"-bet",m,id);credited=BigInt(r.reward);
  transaction(n,"win",credited,now,id+"-reward",m,id);
  if(r.freeAwarded)v.bonuses[m]={id,remaining:r.freeAwarded,stake:String(stake),pending:"0",positions:blankPositions(conf),carry:"0",config:duplicate(conf),played:0};
 }else{
  const left=bonus.remaining-1+r.freeAwarded,pending=BigInt(bonus.pending)+BigInt(r.reward);
  // A durable zero-valued receipt for each completed free spin makes replays idempotent.
  transaction(n,"win",0n,now,id+"-spin",m,bonus.id);
  if(left>0)v.bonuses[m]={...bonus,remaining:left,pending:String(pending),positions:r.positions,carry:r.carry,played:bonus.played+1};
  else{credited=pending;transaction(n,"win",pending,now,bonus.id+"-session",m,bonus.id);delete v.bonuses[m];}
 }
 const record:Record4={id,at:now,machine:m,version:conf.version,stake:String(stake),debit:free?"0":String(stake),reward:r.reward,credited:String(credited),free,award:r.freeAwarded,scatters:r.scatters,cascadeCount:r.cascadeCount,groups:r.groups.map(g=>({symbol:g.symbol,size:g.cells.length,multiplier:g.multiplier,reward:g.reward})),maxMultiplier:r.maxMultiplier,wave:r.wave,carry:r.carry,multiplier:r.multiplier,balance:n.balance,finalGrid:r.finalGrid,positions:r.positions};
 const s=v.stats[m];s.turns++;if(free)s.free++;if(BigInt(record.reward)>BigInt(record.debit))s.positive++;
 s.groups+=r.groups.length;s.cascades+=r.cascadeCount;s.maxCascade=Math.max(s.maxCascade,r.cascadeCount);s.scatters+=r.scatters;if(r.freeAwarded)s.bonus++;
 s.staked=String(BigInt(s.staked)+BigInt(record.debit));s.reward=String(BigInt(s.reward)+BigInt(record.reward));s.credited=String(BigInt(s.credited)+credited);
 if(BigInt(r.maxMultiplier)>BigInt(s.maxMultiplier))s.maxMultiplier=r.maxMultiplier;
 for(const g of r.groups){s.cells+=g.cells.length;s.maxGroup=Math.max(s.maxGroup,g.cells.length);s.groupsBy[g.symbol]=(s.groupsBy[g.symbol]??0)+1;}
 for(const [k,count] of Object.entries(r.appearances))s.appearances[k]=(s.appearances[k]??0)+count;
 v.records[m].push(record);v.records[m]=v.records[m].slice(-50);v.profileRevision++;n.xp+=10;
 return {profile:n,record,result:r};
}
export function updateNickname(p:Profile,name:string,now=Date.now()){
 const n=migrateV4(p),v=n.v4!,s=name.trim();if(s.length<1||s.length>24)throw Error("Pseudo : 1 à 24 caractères");
 if(v.nicknameAt&&now-v.nicknameAt<30*DAY)throw Error("Le pseudo est modifiable tous les 30 jours.");
 n.nickname=s;v.nicknameAt=now;v.profileRevision++;return n;
}
export function assertV4(p:Profile){
 const v=p.v4!,bad=(msg:string):never=>{throw Error("Sauvegarde V4 invalide : "+msg)},nat=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0,amount=(x:unknown)=>typeof x==="string"&&/^\d+$/.test(x);
 if(v.schema!==4||!nat(v.nicknameAt)||!nat(v.profileRevision)||typeof v.publicProfile!=="boolean"||!v.records||!v.stats||!v.bonuses||!v.configs||!Array.isArray(v.wheel)||v.wheel.length>50)bad("structure");
 if(v.arcade)assertArcade(p,v.arcade);
 const tx=new Map(p.transactions.map(t=>[t.id,t]));
 for(const m of gameIds){
  const c=v.configs[m];if(c){validateConfig(c);if(c.id!==m)bad("configuration");}
  const b=v.bonuses[m];if(b){
   validateConfig(b.config);if(b.config.id!==m||!nat(b.remaining)||b.remaining<1||!nat(b.played)||!amount(b.stake)||BigInt(b.stake)<=0n||!amount(b.pending)||!amount(b.carry)||!Array.isArray(b.positions)||b.positions.length!==b.config.rows||b.positions.some(row=>!Array.isArray(row)||row.length!==b.config.cols||row.some(x=>!amount(x)))||tx.has(b.id+"-session")||!tx.has(b.id+"-bet"))bad("bonus");
  }
  const s=v.stats[m],rs=v.records[m];if(!s||!Array.isArray(rs)||rs.length>50||new Set(rs.map(r=>r.id)).size!==rs.length)bad("historique");
  if(![s.turns,s.free,s.positive,s.groups,s.cells,s.cascades,s.maxCascade,s.maxGroup,s.bonus,s.scatters].every(nat)||![s.maxMultiplier,s.staked,s.reward,s.credited].every(amount)||!s.appearances||!s.groupsBy||!Object.values(s.appearances).every(nat)||!Object.values(s.groupsBy).every(nat)||s.turns<rs.length||s.free>s.turns||s.positive>s.turns)bad("statistiques");
  for(const r of rs){
   if(r.machine!==m||!nat(r.at)||typeof r.id!=="string"||typeof r.version!=="string"||typeof r.free!=="boolean"||![r.stake,r.debit,r.reward,r.credited,r.maxMultiplier,r.carry,r.multiplier,r.balance].every(amount)||![r.award,r.scatters,r.cascadeCount].every(nat)||!Array.isArray(r.groups)||r.groups.some(g=>!nat(g.size)||!amount(g.multiplier)||!amount(g.reward)||typeof g.symbol!=="string")||!Array.isArray(r.finalGrid)||!Array.isArray(r.positions)||!Array.isArray(r.wave))bad("tour");
   if(r.free){if(!tx.has(r.id+"-spin")||r.debit!=="0")bad("reçu de tour gratuit");}else if(tx.get(r.id+"-bet")?.amount!==String(-BigInt(r.stake))||tx.get(r.id+"-reward")?.amount!==r.reward||r.credited!==r.reward)bad("transaction de tour");
  }
 }
 let last=-Infinity;for(const w of v.wheel){if(!nat(w.at)||w.at-last<DAY||!wheelSectors.some(s=>s.id===w.sector)||!amount(w.reward)||tx.get(w.id)?.amount!==w.reward)bad("roue");last=w.at;}
}
