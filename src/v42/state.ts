import {assertJourneys,type Journey5State} from "../v5/journey.ts";
import {assertFusion,type FusionState} from "../v5/fusion.ts";
import {assertExpansion,newExpansion,type ExpansionState} from "../v43/state.ts";
import type {Profile} from "../core/profile.ts";
import {duplicate,transaction} from "../core/profile.ts";
import type {RandomProvider} from "../engine/types.ts";
import {defaultArcade,validateArcade,validatePlinko,packIds,type ArcadeConfig,type PackId} from "./config.ts";
import {dropPlinko,plinkoFromPath,type PlinkoResult} from "./plinko.ts";
export interface PlinkoRecord extends PlinkoResult{id:string;at:number;version:string;balance:string;config:ArcadeConfig["plinko"];seriesId?:string}
export type PlinkoSeries={id:string;at:number;count:number;stake:string;reward:string;net:string};
export interface Arcade42{journeysV5?:Journey5State;fusionV5?:FusionState;series?:PlinkoSeries[];expansion?:ExpansionState;config:ArcadeConfig;records:PlinkoRecord[];stats:{turns:number;positive:number;staked:string;reward:string;maxBps:number;slots:Record<string,number>};packUpdatedAt:number}
export const newArcade=():Arcade42=>({expansion:newExpansion(),config:duplicate(defaultArcade),records:[],stats:{turns:0,positive:0,staked:"0",reward:"0",maxBps:0,slots:{}},packUpdatedAt:0});
export const arcadeFor=(p:Profile)=>p.v4?.arcade??newArcade();
export function playPlinko(p:Profile,stake:bigint,rng:RandomProvider,id:string,now=Date.now(),local?:{config:ArcadeConfig["plinko"];seriesId:string}){
 const n=duplicate(p);if(!n.v4)throw Error("Profil non migré");const a=n.v4.arcade??=newArcade(),c=local?validatePlinko(local.config):a.config.plinko;
 if(!a.config.catalog.find(x=>x.id==="plinko")?.available)throw Error("Plinko indisponible");
 if(!id||stake<BigInt(c.bet.min)||stake>BigInt(c.bet.max)||stake>BigInt(n.balance)||n.transactions.some(t=>t.id===id+"-bet"||t.id===id+"-reward"))throw Error("Mise ou identifiant invalide");
 const r=dropPlinko(c,stake,rng);transaction(n,"bet",-stake,now,id+"-bet","plinko",id);transaction(n,"win",BigInt(r.reward),now,id+"-reward","plinko",id);
 const record:PlinkoRecord={...r,id,at:now,version:local?"5.0.0-plinko-1":a.config.version,balance:n.balance,config:duplicate(c),...(local?{seriesId:local.seriesId}:{})};
 if(local){const history=a.series??=[];let series=history.find(x=>x.id===local.seriesId);if(!series){series={id:local.seriesId,at:now,count:0,stake:"0",reward:"0",net:"0"};history.push(series);}series.count++;series.stake=String(BigInt(series.stake)+stake);series.reward=String(BigInt(series.reward)+BigInt(r.reward));series.net=String(BigInt(series.reward)-BigInt(series.stake));a.series=history.slice(-50);n.v4.profileRevision++;}
 a.records.push(record);a.records=a.records.slice(-50);const s=a.stats;s.turns++;if(BigInt(r.net)>0n)s.positive++;s.staked=String(BigInt(s.staked)+stake);s.reward=String(BigInt(s.reward)+BigInt(r.reward));s.maxBps=Math.max(s.maxBps,r.multiplierBps);const key=c.rows+":"+r.slot;s.slots[key]=(s.slots[key]??0)+1;n.xp+=10;
 return{profile:n,record,result:r};
}
export function purchasePack(p:Profile,id:PackId,tx:string,now=Date.now()){
 const n=duplicate(p),a=n.v4?.arcade??newArcade(),pack=a.config.packs.find(x=>x.id===id);if(!pack?.available||n.inventory.includes(id))throw Error("Pack indisponible ou déjà possédé");
 transaction(n,"cosmetic",-BigInt(pack.price),now,tx,undefined,id);n.inventory.push(id);if(n.v4){n.v4.arcade=a;a.packUpdatedAt=now;}return n;
}
export function setPack(p:Profile,id:PackId|null,now=Date.now()){
 const n=duplicate(p);if(id!==null&&(!packIds.includes(id)||!n.inventory.includes(id)))throw Error("Pack non possédé");n.equippedSlots={...n.equippedSlots};if(id)n.equippedSlots.theme=id;else delete n.equippedSlots.theme;
 if(n.v4){n.v4.arcade??=newArcade();n.v4.arcade.packUpdatedAt=now;}return n;
}
export function cosmeticSnapshot(p:Profile){const a=arcadeFor(p);return{owned:p.inventory.filter(x=>packIds.includes(x as PackId)) as PackId[],equipped:packIds.includes(p.equippedSlots?.theme as PackId)?p.equippedSlots!.theme as PackId:null,updatedAt:a.packUpdatedAt};}
export function mergePacks(p:Profile,r:{owned:PackId[];equipped:PackId|null;updatedAt:number}){
 if(!Array.isArray(r.owned)||r.owned.some(x=>!packIds.includes(x))||r.equipped!==null&&!r.owned.includes(r.equipped)||!Number.isSafeInteger(r.updatedAt)||r.updatedAt<0)throw Error("Synchronisation des packs invalide");
 const n=duplicate(p);n.inventory=[...new Set([...n.inventory,...r.owned])];if(n.v4){const a=n.v4.arcade??=newArcade();if(r.updatedAt>=a.packUpdatedAt){n.equippedSlots={...n.equippedSlots};if(r.equipped)n.equippedSlots.theme=r.equipped;else delete n.equippedSlots.theme;a.packUpdatedAt=r.updatedAt;}}return n;
}
export function assertArcade(p:Profile,a:Arcade42){
 validateArcade(a.config);if(a.fusionV5)assertFusion(p,a.fusionV5);if(a.journeysV5)assertJourneys(p,a.journeysV5);if(a.expansion)assertExpansion(p,a.expansion);const nat=(x:unknown)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=0;const amount=(x:unknown)=>typeof x==="string"&&/^\d+$/.test(x);const s=a.stats;
 if(!nat(a.packUpdatedAt)||!Array.isArray(a.records)||a.records.length>50||new Set(a.records.map(r=>r.id)).size!==a.records.length||!s||![s.turns,s.positive,s.maxBps].every(nat)||s.positive>s.turns||s.turns<a.records.length||![s.staked,s.reward].every(amount)||!s.slots||!Object.values(s.slots).every(nat))throw Error("Sauvegarde Plinko invalide");
 if(a.series&&(!Array.isArray(a.series)||a.series.length>50||new Set(a.series.map(x=>x.id)).size!==a.series.length||a.series.some(x=>typeof x.id!=="string"||!nat(x.at)||!nat(x.count)||x.count<1||!amount(x.stake)||!amount(x.reward)||String(BigInt(x.reward)-BigInt(x.stake))!==x.net)))throw Error("Série Plinko invalide");
 const tx=new Map(p.transactions.map(t=>[t.id,t]));for(const r of a.records){const x=plinkoFromPath(r.config,BigInt(r.stake),r.directions);if(!nat(r.at)||!amount(r.balance)||x.reward!==r.reward||x.net!==r.net||x.slot!==r.slot||x.multiplierBps!==r.multiplierBps||tx.get(r.id+"-bet")?.amount!==String(-BigInt(r.stake))||tx.get(r.id+"-reward")?.amount!==r.reward)throw Error("Historique Plinko invalide");}
}
