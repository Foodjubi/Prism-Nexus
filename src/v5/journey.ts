import {duplicate,transaction,type Profile} from '../core/profile.ts';
import type {RandomProvider} from '../engine/types.ts';
import {migrateV4} from '../v4/state.ts';
import {crystal} from '../v4/config.ts';
import type {JourneyId} from '../v43/games.ts';
export const FLIGHT_RANGE=1n<<64n;
/** Hundredths of x1. The finite RNG representation, not a configurable win cap. */
export const FLIGHT_REPRESENTATION=85n*FLIGHT_RANGE;
export const FLIGHT_PERIOD_MS=12000;
export const flightFactor=(elapsedMs:number):bigint=>{
 if(!Number.isSafeInteger(elapsedMs)||elapsedMs<0)throw Error('Invalid elapsed time');
 const octave=Math.floor(elapsedMs/FLIGHT_PERIOD_MS),remain=elapsedMs%FLIGHT_PERIOD_MS;if(octave>64)return FLIGHT_REPRESENTATION;
 const scale=100n*(1n<<BigInt(octave)),raw=scale*(BigInt(FLIGHT_PERIOD_MS+remain))/BigInt(FLIGHT_PERIOD_MS);return raw>FLIGHT_REPRESENTATION?FLIGHT_REPRESENTATION:raw;
};
export function flightDraw(rng:RandomProvider){const word=()=>{const v=rng.next();if(!Number.isFinite(v)||v<0||v>=1)throw Error('Invalid random sample');return BigInt(Math.floor(v*4294967296));};const k=(word()<<32n)+word()+1n;return 85n*FLIGHT_RANGE/k;}
export function flightProbability(factor:bigint){if(factor<100n||factor>FLIGHT_REPRESENTATION)throw Error('Invalid factor');return{numerator:85n*FLIGHT_RANGE/factor,denominator:FLIGHT_RANGE};}
export function flightDeadline(threshold:bigint):number{
 if(threshold<100n)return 0;if(threshold>FLIGHT_REPRESENTATION)throw Error('Invalid threshold');
 const reached=(ms:number)=>threshold===FLIGHT_REPRESENTATION?flightFactor(ms)>=threshold:flightFactor(ms)>threshold;
 let lo=0,hi=FLIGHT_PERIOD_MS*66;while(lo<hi){const m=Math.floor((lo+hi)/2);if(reached(m))hi=m;else lo=m+1;}return lo;
}
export function factorLabel(cents:bigint){return '×'+(cents/100n).toString()+','+(cents%100n).toString().padStart(2,'0');}
/** Deterministic visible obstacle windows. No random skill outcome, no hidden aim correction. */
export const CHICKEN_STAGES=10;
export function chickenWindow(stage:number){if(!Number.isSafeInteger(stage)||stage<0||stage>=CHICKEN_STAGES)throw Error('Invalid stage');const duration=1600-40*stage,center=Math.floor(duration*(.47+(stage%3)*.07)),half=270-15*stage;return{duration,open:center-half,close:center+half};}
export function chickenHit(stage:number,elapsed:number){const w=chickenWindow(stage);return Number.isSafeInteger(elapsed)&&elapsed>=w.open&&elapsed<=w.close;}
type Base={id:string;machine:JourneyId;stake:string;practice:boolean;createdAt:number};
export type FlightRound=Base&{kind:'flight';threshold:string;deadline:number;startedAt:number};
export type ChickenRound=Base&{kind:'chicken';stage:number;stageStartedAt:number|null};
export type JourneyRound=FlightRound|ChickenRound;
export type JourneyRecord={id:string;machine:JourneyId;kind:JourneyRound['kind'];at:number;stake:string;reward:string;net:string;factor:string;passed:number;version:'5.0.0-journey-1';reason:'cashout'|'technical-bound'|'ended'|'obstacle'|'complete'|'clock'};
export type Journey5State={active:Partial<Record<JourneyId,JourneyRound>>;records:Record<JourneyId,JourneyRecord[]>;stats:Record<JourneyId,{turns:number;positive:number;staked:string;reward:string}>};
const ids:JourneyId[]=['sky-flight','rocket-rise','chicken-wheel'];
export const emptyJourneys=():Journey5State=>({active:{},records:{'sky-flight':[],'rocket-rise':[],'chicken-wheel':[]},stats:Object.fromEntries(ids.map(id=>[id,{turns:0,positive:0,staked:'0',reward:'0'}])) as Journey5State['stats']});
export const journeysFor=(p:Profile)=>p.v4?.arcade?.journeysV5??emptyJourneys();
const clock=(now:number)=>{if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid time');};
function state(p:Profile){const n=migrateV4(p),v=n.v4!,s=v.arcade!.journeysV5??=emptyJourneys();return{n,v,s};}
export function startJourney(p:Profile,machine:JourneyId,stake:bigint,practice:boolean,rng:RandomProvider,id:string,now:number){clock(now);const {n,v,s}=state(p);if(!ids.includes(machine)||!id||s.active[machine]||n.transactions.some(t=>t.id===id+'-bet'||t.id===id+'-reward')||!v.arcade!.config.catalog.find(g=>g.id===machine)?.available)throw Error('Manche indisponible');if(!practice&&(stake<BigInt(crystal.bet.min)||stake>BigInt(crystal.bet.max)||stake>BigInt(n.balance)))throw Error('Mise indisponible');const base={id,machine,stake:String(practice?0n:stake),practice,createdAt:now};let r:JourneyRound;
 if(machine==='chicken-wheel')r={...base,kind:'chicken',stage:0,stageStartedAt:null};else{const threshold=flightDraw(rng);r={...base,kind:'flight',threshold:String(threshold),deadline:flightDeadline(threshold),startedAt:now};}
 if(!practice)transaction(n,'bet',-stake,now,id+'-bet',machine,id);s.active[machine]=r;v.profileRevision++;return{profile:n,round:r};}
function settle(p:Profile,machine:JourneyId,id:string,now:number,factor:bigint,passed:number,reason:JourneyRecord['reason']){clock(now);const {n,v,s}=state(p),r=s.active[machine];if(!r||r.id!==id)throw Error('Manche déjà terminée');const stake=BigInt(r.stake),reward=r.practice?0n:stake*factor/100n,rec:JourneyRecord={id,machine,kind:r.kind,at:now,stake:r.stake,reward:String(reward),net:String(reward-stake),factor:String(factor),passed,version:'5.0.0-journey-1',reason};delete s.active[machine];if(!r.practice){transaction(n,'win',reward,now,id+'-reward',machine,id);s.records[machine].push(rec);s.records[machine]=s.records[machine].slice(-50);const t=s.stats[machine];t.turns++;if(reward>stake)t.positive++;t.staked=String(BigInt(t.staked)+stake);t.reward=String(BigInt(t.reward)+reward);n.xp+=10;}v.profileRevision++;return{profile:n,record:rec};}
export function finishFlight(p:Profile,machine:JourneyId,id:string,now:number,cashout:boolean){clock(now);const r=journeysFor(p).active[machine];if(!r||r.id!==id||r.kind!=='flight')throw Error('Vol absent ou terminé');const t=now-r.startedAt,threshold=BigInt(r.threshold);if(t<0)return settle(p,machine,id,now,0n,0,'clock');if(t>=r.deadline)return threshold===FLIGHT_REPRESENTATION?settle(p,machine,id,now,threshold,0,'technical-bound'):settle(p,machine,id,now,0n,0,'ended');if(!cashout)throw Error('Vol toujours en cours');return settle(p,machine,id,now,flightFactor(t),0,'cashout');}
export function continueChicken(p:Profile,id:string,now:number){clock(now);const {n,v,s}=state(p),r=s.active['chicken-wheel'];if(!r||r.id!==id||r.kind!=='chicken'||r.stageStartedAt!==null||now<r.createdAt)throw Error('Segment non disponible');r.stageStartedAt=now;v.profileRevision++;return{profile:n,round:r};}
export function jumpChicken(p:Profile,id:string,now:number,timeout=false){clock(now);const r=journeysFor(p).active['chicken-wheel'];if(!r||r.id!==id||r.kind!=='chicken'||r.stageStartedAt===null)throw Error('Segment non actif');const elapsed=now-r.stageStartedAt,window=chickenWindow(r.stage);if(timeout&&elapsed>=0&&elapsed<=window.duration)throw Error('Segment toujours actif');if(elapsed<0||timeout||!chickenHit(r.stage,elapsed))return settle(p,'chicken-wheel',id,now,0n,r.stage,elapsed<0?'clock':'obstacle');if(r.stage+1===CHICKEN_STAGES)return settle(p,'chicken-wheel',id,now,1000n,CHICKEN_STAGES,'complete');const {n,v,s}=state(p),next=s.active['chicken-wheel'] as ChickenRound;next.stage++;next.stageStartedAt=null;v.profileRevision++;return{profile:n,round:next};}
export function assertJourneys(p:Profile,s:Journey5State){const tx=new Map(p.transactions.map(t=>[t.id,t])),money=(x:string)=>typeof x==='string'&&/^\d+$/.test(x);for(const id of ids){const active=s.active[id],records=s.records[id],st=s.stats[id];if(!records||records.length>50||new Set(records.map(r=>r.id)).size!==records.length||!st||!Number.isSafeInteger(st.turns)||st.turns<records.length||!money(st.reward)||!money(st.staked))throw Error('Statistiques parcours invalides');if(active){if(active.machine!==id||!money(active.stake)||!Number.isSafeInteger(active.createdAt)||!active.practice&&tx.get(active.id+'-bet')?.amount!==String(-BigInt(active.stake))||tx.has(active.id+'-reward'))throw Error('Manche invalide');if(active.kind==='flight'&&(!money(active.threshold)||flightDeadline(BigInt(active.threshold))!==active.deadline||active.startedAt!==active.createdAt)||active.kind==='chicken'&&(!Number.isSafeInteger(active.stage)||active.stage<0||active.stage>=CHICKEN_STAGES||active.stageStartedAt!==null&&(!Number.isSafeInteger(active.stageStartedAt)||active.stageStartedAt<active.createdAt)))throw Error('État parcours invalide');}
 for(const r of records){if(r.machine!==id||!money(r.stake)||!money(r.factor)||!money(r.reward)||BigInt(r.stake)*BigInt(r.factor)/100n!==BigInt(r.reward)||String(BigInt(r.reward)-BigInt(r.stake))!==r.net||tx.get(r.id+'-bet')?.amount!==String(-BigInt(r.stake))||tx.get(r.id+'-reward')?.amount!==r.reward)throw Error('Historique parcours invalide');}}
}
