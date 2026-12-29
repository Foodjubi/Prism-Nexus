import type {MachineConfig,SymbolDefinition} from "../../engine/types.ts";
import {symbols as previous} from "../crystal-rush/symbols.config.ts";
const base=previous.filter(s=>s.kind==="gem").slice(0,8);
export const gems:SymbolDefinition[]=base.map((s,i)=>({...s,weight:125,rarity:"Standard",payouts:{"5":19200,"6":28800,"7":48000,"8":78000,"9":120000,"10":192000,"12":336000,"15":720000,"20":1800000,"30":6000000,"40":12000000,"49":24000000}}));
export const prism:MachineConfig={
 id:"prism-nexus-v3",name:"Prism Nexus",description:"Cristaux et cascades",descriptionEn:"Crystals and cascades",
 symbols:[...gems,{id:"scatter",name:"Scatter",nameEn:"Scatter",kind:"scatter",weight:12,rarity:"Spécial",color:"#95a4b2",asset:"scatter",payouts:{}}],
 difficulties:[{id:"standard",name:"Standard",nameEn:"Standard",grid:{rows:7,cols:7,minimum:5,diagonal:false},weights:{},payoutScaleBps:10000,bet:{minimum:"100",presets:["100","500","1000","2500","5000","10000","25000","50000","100000","250000","500000","1000000"]},volatility:"Non calibrée",volatilityEn:"Not calibrated"}],
 multipliers:{levels:[2],strategy:"product",preserveFree:false,appearance:"first-hit"},cascade:"gravity",
 bonus:{scatterCount:3,freeCount:10,retrigger:true,reactor:{enabled:false,fragments:1,reward:"0"}},
 scatterAwards:{"3":10,"4":15,"5":20,"6":25,"7":30},progressive:true,
 theme:{accent:"#444b52",background:"#f4f3f1",logo:"prism"},unlockLevel:1,maxCascades:10000
};
export const difficulty=prism.difficulties[0];
