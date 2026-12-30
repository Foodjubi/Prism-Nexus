import type {Profile} from '../core/profile.ts';
import {physicalConfigs,fusionPhysicalConfig,fusionFactors} from '../v5/config.ts';
import {validateConfig,PROBABILITY,type GameConfig} from '../v4/config.ts';
import {defaultArcade,validateArcade,validatePlinko,type ArcadeConfig,type PlinkoConfig} from '../v42/config.ts';
const plinko12Bps=[250000,80000,30000,16000,9000,4500,3000,4500,9000,16000,30000,80000,250000];
import {validateBet} from '../v43/games.ts';
export type FlightSettings={survivalPpm:number;periodMs:number;bet:GameConfig['bet']};
export type ChickenSettings={probabilitiesPpm:number[];stepMs:number;bet:GameConfig['bet'];mode:'chance'|'skill'};
export type LocalWheelSector={id:string;label:string;weight:number;reward:string;cosmetic?:'aura'};
export type OfflineConfig={version:1;revision:number;crystal:GameConfig;ocean:GameConfig;fusion:GameConfig;fusionFactors:{bps:number;weight:number}[];fusionPhaseMs:number;plinko12:PlinkoConfig;plinko16:PlinkoConfig;flight:FlightSettings;rocket:FlightSettings;chicken:ChickenSettings;wheel:LocalWheelSector[];arcade:ArcadeConfig};
export const OFFLINE_PHYSICAL='5.1.0-offline-';
const clone=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
export const defaultWheel:LocalWheelSector[]=[
 {id:'w1',label:'5 000',weight:35,reward:'500000'},{id:'w2',label:'7 500',weight:24,reward:'750000'},
 {id:'w3',label:'10 000',weight:18,reward:'1000000'},{id:'w4',label:'15 000',weight:10,reward:'1500000'},
 {id:'w5',label:'25 000',weight:6,reward:'2500000'},{id:'w6',label:'50 000',weight:4,reward:'5000000'},
 {id:'w7',label:'100 000',weight:2,reward:'10000000'},{id:'w8',label:'Aura',weight:1,reward:'0',cosmetic:'aura'}];
export function defaultOffline():OfflineConfig{
 const crystal=clone(physicalConfigs['crystal-rush']),ocean=clone(physicalConfigs['abyssal-surge']),fusion=clone(fusionPhysicalConfig);
 for(const c of [crystal,ocean,fusion])c.version=OFFLINE_PHYSICAL+'1';
 ocean.wave.chance=400000;
 // V5.1 provisional base table recalibrated for the more frequent independent waves.
 const oceanBase=[5,7,14,30,72,144,0];ocean.symbols=ocean.symbols.map((symbol,i)=>({...symbol,baseBps:oceanBase[i]}));
 // P(>=1 new Scatter) across a full 30-cell grid is ≈26%; the independent wave chance is higher.
 const p16={...clone(defaultArcade.plinko),maxActive:50,intervalMs:300};
 const p12={...clone(p16),rows:12,rightPpm:Array(12).fill(500000),multipliersBps:[...plinko12Bps]};
 const bet=clone(crystal.bet),flight={survivalPpm:850000,periodMs:12000,bet};
 return {version:1,revision:1,crystal,ocean,fusion,fusionFactors:clone([...fusionFactors]),fusionPhaseMs:550,plinko12:p12,plinko16:p16,flight,rocket:clone(flight),chicken:{probabilitiesPpm:Array(10).fill(780000),stepMs:500,bet:clone(bet),mode:'chance'},wheel:clone(defaultWheel),arcade:clone(defaultArcade)};
}
const int=(x:unknown,a:number,b:number)=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=a&&x<=b;
export function validateOffline(c:OfflineConfig):OfflineConfig{
 if(!c||c.version!==1||!int(c.revision,1,1e9))throw Error('Version de configuration locale invalide');
 for(const [name,id] of [['crystal','crystal-rush'],['ocean','abyssal-surge'],['fusion','crystal-rush']] as const){const machine=validateConfig(c[name]);if(machine.id!==id||!machine.version.startsWith(OFFLINE_PHYSICAL))throw Error('Identifiant de machine invalide');}
 // Compare probability of at least one Scatter in a full grid against independent wave on a scatter-free eligible sequence.
 const scatter=c.ocean.symbols.find(s=>s.id==='scatter')!.weight;
 const full=1-Math.pow(1-scatter/PROBABILITY,c.ocean.rows*c.ocean.cols);
 if(c.ocean.wave.chance/PROBABILITY*(1-full)<=full)throw Error('Ocean : la chance de vague effective sur une grille sans Scatter doit dépasser la probabilité d’au moins un Scatter sur une grille complète ('+(full*100).toFixed(2)+' %).');
 if(!Array.isArray(c.fusionFactors)||c.fusionFactors.length<1||c.fusionFactors.length>20||!c.fusionFactors.some(x=>x.bps===10000)||new Set(c.fusionFactors.map(x=>x.bps)).size!==c.fusionFactors.length||c.fusionFactors.some(x=>!int(x.bps,10000,1000000000)||!int(x.weight,1,PROBABILITY))||c.fusionFactors.reduce((a,x)=>a+x.weight,0)!==PROBABILITY||!int(c.fusionPhaseMs,100,2500))throw Error('Facteurs Fusion invalides');
 validatePlinko(c.plinko12);validatePlinko(c.plinko16);if(c.plinko12.rows!==12||c.plinko16.rows!==16)throw Error('Plinko : 12 ou 16 rangées');
 for(const f of [c.flight,c.rocket]){if(!f||!int(f.survivalPpm,10000,1000000)||!int(f.periodMs,1000,60000))throw Error('Paramètres de vol invalides');validateBet(f.bet);}
 const ch=c.chicken;if(!ch||!['chance','skill'].includes(ch.mode)||!Array.isArray(ch.probabilitiesPpm)||ch.probabilitiesPpm.length!==10||ch.probabilitiesPpm.some(x=>!int(x,0,PROBABILITY))||!int(ch.stepMs,100,5000))throw Error('Configuration Chicken invalide');validateBet(ch.bet);
 if(!Array.isArray(c.wheel)||c.wheel.length!==defaultWheel.length||c.wheel.some((s,i)=>s.id!==defaultWheel[i].id||s.cosmetic!==defaultWheel[i].cosmetic||!int(s.weight,1,100)||typeof s.label!=='string'||s.label.length>30||typeof s.reward!=='string'||!/^\d{1,40}$/.test(s.reward))||c.wheel.reduce((n,s)=>n+s.weight,0)!==100)throw Error('Roue : 8 secteurs, poids total 100');
 validateArcade(c.arcade);return c;
}
export function configOf(p:Profile){return p.offline??defaultOffline();}
export function prepareOffline(p:Profile):Profile{
 if(!p.offline){p.offline=defaultOffline();if(p.v4?.arcade?.config)p.offline.arcade=clone(p.v4.arcade.config);for(const entry of p.offline.arcade.catalog)entry.available=true;}
 validateOffline(p.offline);
 const b=p.v4?.bonuses["abyssal-surge"];if(b&&!b.config.version.startsWith(OFFLINE_PHYSICAL)){b.config={...b.config,version:OFFLINE_PHYSICAL+"resume",wave:{...b.config.wave,chance:0}};}
 if(p.v4?.arcade)p.v4.arcade.config=clone(p.offline.arcade);
 return p;
}
export function publishOffline(p:Profile,draft:OfflineConfig):Profile{
 const c=clone(draft);c.revision=configOf(p).revision+1;for(const m of [c.crystal,c.ocean,c.fusion])m.version=OFFLINE_PHYSICAL+c.revision;
 p.offline=validateOffline(c);if(p.v4?.arcade)p.v4.arcade.config=clone(c.arcade);return p;
}
/** Administrative reserve is only used in a separate sandbox wallet. No player wallet change. */
export function adminReserve(p:Profile):bigint{
 const c=configOf(p),values=[c.crystal.bet.max,c.ocean.bet.max,c.fusion.bet.max,c.plinko12.bet.max,c.plinko16.bet.max,c.flight.bet.max,c.rocket.bet.max,c.chicken.bet.max,...c.arcade.packs.map(x=>x.price),...Object.values(c.arcade.cosmeticPrices??{})];
 return values.reduce((n,s)=>{const a=BigInt(s);return a>n?a:n},100000000n);
}
