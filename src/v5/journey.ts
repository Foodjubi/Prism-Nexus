import {duplicate,transaction,type Profile} from '../core/profile.ts';
import type {RandomProvider} from '../engine/types.ts';
import {migrateV4} from '../v4/state.ts';
import {crystal} from '../v4/config.ts';
import {uniformInt} from './cascades.ts';
import type {FlightSettings,ChickenSettings} from '../v51/config.ts';
import type {JourneyId} from '../v43/games.ts';
export const FLIGHT_RANGE=1n<<64n;
/** Hundredths of x1. The finite RNG representation, not a configurable win cap. */
export const FLIGHT_REPRESENTATION=85n*FLIGHT_RANGE;
export const FLIGHT_PERIOD_MS=12000;
export const flightBound=(survivalPpm=850000)=>BigInt(survivalPpm)*100n*FLIGHT_RANGE/1000000n;
export const flightFactor=(elapsedMs:number,period=FLIGHT_PERIOD_MS,bound=FLIGHT_REPRESENTATION):bigint=>{
 if(!Number.isSafeInteger(elapsedMs)||elapsedMs<0)throw Error('Invalid elapsed time');
 const octave=Math.floor(elapsedMs/period),remain=elapsedMs%period;if(octave>64)return bound;
 const scale=100n*(1n<<BigInt(octave)),raw=scale*(BigInt(period+remain))/BigInt(period);return raw>bound?bound:raw;
};
export function flightDraw(rng:RandomProvider,survivalPpm=850000){const word=()=>{const v=rng.next();if(!Number.isFinite(v)||v<0||v>=1)throw Error('Invalid random sample');return BigInt(Math.floor(v*4294967296));};const k=(word()<<32n)+word()+1n;return flightBound(survivalPpm)/k;}
export function flightProbability(factor:bigint,survivalPpm=850000){if(factor<100n||factor>flightBound(survivalPpm))throw Error('Invalid factor');return{numerator:flightBound(survivalPpm)/factor,denominator:FLIGHT_RANGE};}
export function flightDeadline(threshold:bigint,period=FLIGHT_PERIOD_MS,bound=FLIGHT_REPRESENTATION):number{
 if(threshold<100n)return 0;if(threshold>bound)throw Error('Invalid threshold');
 const reached=(ms:number)=>threshold===bound?flightFactor(ms,period,bound)>=threshold:flightFactor(ms,period,bound)>threshold;
 let lo=0,hi=period*66;while(lo<hi){const m=Math.floor((lo+hi)/2);if(reached(m))hi=m;else lo=m+1;}return lo;
}
export function factorLabel(cents:bigint){return '×'+(cents/100n).toString()+','+(cents%100n).toString().padStart(2,'0');}
/** Deterministic visible obstacle windows. No random skill outcome, no hidden aim correction. */
export const CHICKEN_STAGES=10;
export function chickenWindow(stage:number){if(!Number.isSafeInteger(stage)||stage<0||stage>=CHICKEN_STAGES)throw Error('Invalid stage');const duration=1600-40*stage,center=Math.floor(duration*(.47+(stage%3)*.07)),half=270-15*stage;return{duration,open:center-half,close:center+half};}
export function chickenHit(stage:number,elapsed:number){const w=chickenWindow(stage);return Number.isSafeInteger(elapsed)&&elapsed>=w.open&&elapsed<=w.close;}
type Base={id:string;machine:JourneyId;stake:string;practice:boolean;createdAt:number};
export type FlightRound=Base&{kind:'flight';threshold:string;deadline:number;startedAt:number;flightSettings?:FlightSettings};
export type ChickenRound=Base&{kind:'chicken';stage:number;stageStartedAt:number|null;road?:ChickenSettings};
export type JourneyRound=FlightRound|ChickenRound;
export type JourneyRecord={id:string;machine:JourneyId;kind:JourneyRound['kind'];at:number;stake:string;reward:string;net:string;factor:string;passed:number;version:'5.0.0-journey-1'|'5.1.0-road-1'|'5.1.0-flight-1';road?:ChickenSettings;flightSettings?:FlightSettings;reason:'cashout'|'technical-bound'|'ended'|'obstacle'|'complete'|'clock'};
export type Journey5State={active:Partial<Record<JourneyId,JourneyRound>>;records:Record<JourneyId,JourneyRecord[]>;stats:Record<JourneyId,{turns:number;positive:number;staked:string;reward:string}>};
function validFlight(f:FlightSettings|undefined){return !f||Number.isSafeInteger(f.survivalPpm)&&f.survivalPpm>=10000&&f.survivalPpm<=1000000&&Number.isSafeInteger(f.periodMs)&&f.periodMs>=1000&&f.periodMs<=60000;}
function validRoad(r:ChickenSettings|undefined){return !r||['skill','chance'].includes(r.mode)&&Number.isSafeInteger(r.stepMs)&&r.stepMs>=100&&r.stepMs<=5000&&Array.isArray(r.probabilitiesPpm)&&r.probabilitiesPpm.length===10&&r.probabilitiesPpm.every(p=>Number.isSafeInteger(p)&&p>=0&&p<=1000000);}
const ids:JourneyId[]=['sky-flight','rocket-rise','chicken-wheel'];
export const emptyJourneys=():Journey5State=>({active:{},records:{'sky-flight':[],'rocket-rise':[],'chicken-wheel':[]},stats:Object.fromEntries(ids.map(id=>[id,{turns:0,positive:0,staked:'0',reward:'0'}])) as Journey5State['stats']});
export const journeysFor=(p:Profile)=>p.v4?.arcade?.journeysV5??emptyJourneys();
const clock=(now:number)=>{if(!Number.isSafeInteger(now)||now<0)throw Error('Invalid time');};
function state(p:Profile){const n=migrateV4(p),v=n.v4!,s=v.arcade!.journeysV5??=emptyJourneys();return{n,v,s};}
export function startJourney(p:Profile,machine:JourneyId,stake:bigint,practice:boolean,rng:RandomProvider,id:string,now:number){clock(now);const {n,v,s}=state(p);if(!ids.includes(machine)||!id||s.active[machine]||n.transactions.some(t=>t.id===id+'-bet'||t.id===id+'-reward')||!v.arcade!.config.catalog.find(g=>g.id===machine)?.available)throw Error('Manche indisponible');const settings=machine==='chicken-wheel'?p.offline?.chicken:machine==='sky-flight'?p.offline?.flight:p.offline?.rocket;const bet=settings?.bet??crystal.bet;if(!practice&&(stake<BigInt(bet.min)||stake>BigInt(bet.max)||stake>BigInt(n.balance)))throw Error('Mise indisponible');const base={id,machine,stake:String(practice?0n:stake),practice,createdAt:now};let r:JourneyRound;
 if(machine==='chicken-wheel'){const road=p.offline?.chicken;r={...base,kind:'chicken',stage:0,stageStartedAt:null,...(road?{road:structuredClone(road)}:{})};}else{const fs=machine==='sky-flight'?p.offline?.flight:p.offline?.rocket;const threshold=flightDraw(rng,fs?.survivalPpm),bound=flightBound(fs?.survivalPpm);r={...base,kind:'flight',threshold:String(threshold),deadline:flightDeadline(threshold,fs?.periodMs,bound),startedAt:now,...(fs?{flightSettings:structuredClone(fs)}:{})};}
 if(!practice)transaction(n,'bet',-stake,now,id+'-bet',machine,id);s.active[machine]=r;v.profileRevision++;return{profile:n,round:r};}
function settle(p:Profile,machine:JourneyId,id:string,now:number,factor:bigint,passed:number,reason:JourneyRecord['reason']){clock(now);const {n,v,s}=state(p),r=s.active[machine];if(!r||r.id!==id)throw Error('Manche déjà terminée');const stake=BigInt(r.stake),reward=r.practice?0n:stake*factor/100n,rec:JourneyRecord={id,machine,kind:r.kind,at:now,stake:r.stake,reward:String(reward),net:String(reward-stake),factor:String(factor),passed,version:r.kind==='chicken'&&r.road?'5.1.0-road-1':r.kind==='flight'&&r.flightSettings?'5.1.0-flight-1':'5.0.0-journey-1',...(r.kind==='chicken'&&r.road?{road:r.road}:{}),...(r.kind==='flight'&&r.flightSettings?{flightSettings:r.flightSettings}:{}),reason};delete s.active[machine];if(!r.practice){transaction(n,'win',reward,now,id+'-reward',machine,id);s.records[machine].push(rec);s.records[machine]=s.records[machine].slice(-50);const t=s.stats[machine];t.turns++;if(reward>stake)t.positive++;t.staked=String(BigInt(t.staked)+stake);t.reward=String(BigInt(t.reward)+reward);n.xp+=10;}v.profileRevision++;return{profile:n,record:rec};}
export function finishFlight(p:Profile,machine:JourneyId,id:string,now:number,cashout:boolean){clock(now);const r=journeysFor(p).active[machine];if(!r||r.id!==id||r.kind!=='flight')throw Error('Vol absent ou terminé');const t=now-r.startedAt,threshold=BigInt(r.threshold),bound=flightBound(r.flightSettings?.survivalPpm);if(t<0)return settle(p,machine,id,now,0n,0,'clock');if(t>=r.deadline)return threshold===bound?settle(p,machine,id,now,threshold,0,'technical-bound'):settle(p,machine,id,now,0n,0,'ended');if(!cashout)throw Error('Vol toujours en cours');return settle(p,machine,id,now,flightFactor(t,r.flightSettings?.periodMs,bound),0,'cashout');}
export function continueChicken(p:Profile,id:string,now:number){clock(now);const {n,v,s}=state(p),r=s.active['chicken-wheel'];if(!r||r.id!==id||r.kind!=='chicken'||r.road?.mode==='chance'||r.stageStartedAt!==null||now<r.createdAt)throw Error('Segment non disponible');r.stageStartedAt=now;v.profileRevision++;return{profile:n,round:r};}
export function jumpChicken(p:Profile,id:string,now:number,timeout=false){clock(now);const r=journeysFor(p).active['chicken-wheel'];if(!r||r.id!==id||r.kind!=='chicken'||r.road?.mode==='chance'||r.stageStartedAt===null)throw Error('Segment non actif');const elapsed=now-r.stageStartedAt,window=chickenWindow(r.stage);if(timeout&&elapsed>=0&&elapsed<=window.duration)throw Error('Segment toujours actif');if(elapsed<0||timeout||!chickenHit(r.stage,elapsed))return settle(p,'chicken-wheel',id,now,0n,r.stage,elapsed<0?'clock':'obstacle');if(r.stage+1===CHICKEN_STAGES)return settle(p,'chicken-wheel',id,now,1000n,CHICKEN_STAGES,'complete');const {n,v,s}=state(p),next=s.active['chicken-wheel'] as ChickenRound;next.stage++;next.stageStartedAt=null;v.profileRevision++;return{profile:n,round:next};}
/** One locally resolved, persistent road step. expectedStage rejects a stale/double tap. */
export function advanceChicken(p:Profile,id:string,expectedStage:number,rng:RandomProvider,now:number){
 clock(now);const r=journeysFor(p).active['chicken-wheel'];
 if(!r||r.id!==id||r.kind!=='chicken'||r.road?.mode!=='chance'||r.stage!==expectedStage||r.stageStartedAt!==null||now<r.createdAt)throw Error('Étape déjà résolue ou non disponible');
 const ok=uniformInt(rng,1000000)<r.road.probabilitiesPpm[r.stage];
 if(!ok)return settle(p,'chicken-wheel',id,now,0n,r.stage,'obstacle');
 if(r.stage+1===CHICKEN_STAGES)return settle(p,'chicken-wheel',id,now,1000n,CHICKEN_STAGES,'complete');
 const {n,v,s}=state(p),next=s.active['chicken-wheel'] as ChickenRound;next.stage++;v.profileRevision++;return{profile:n,round:next};
}
export function assertJourneys(p:Profile,s:Journey5State){const tx=new Map(p.transactions.map(t=>[t.id,t])),money=(x:string)=>typeof x==='string'&&/^\d+$/.test(x);for(const id of ids){const active=s.active[id],records=s.records[id],st=s.stats[id];if(!records||records.length>50||new Set(records.map(r=>r.id)).size!==records.length||!st||!Number.isSafeInteger(st.turns)||st.turns<records.length||!money(st.reward)||!money(st.staked))throw Error('Statistiques parcours invalides');if(active){if(active.machine!==id||!money(active.stake)||!Number.isSafeInteger(active.createdAt)||!active.practice&&tx.get(active.id+'-bet')?.amount!==String(-BigInt(active.stake))||tx.has(active.id+'-reward'))throw Error('Manche invalide');if(active.kind==='flight'&&(!validFlight(active.flightSettings)||!money(active.threshold)||flightDeadline(BigInt(active.threshold),active.flightSettings?.periodMs,flightBound(active.flightSettings?.survivalPpm))!==active.deadline||active.startedAt!==active.createdAt)||active.kind==='chicken'&&(!validRoad(active.road)||!Number.isSafeInteger(active.stage)||active.stage<0||active.stage>=CHICKEN_STAGES||active.stageStartedAt!==null&&(!Number.isSafeInteger(active.stageStartedAt)||active.stageStartedAt<active.createdAt)))throw Error('État parcours invalide');}
 for(const r of records){if(r.machine!==id||!validRoad(r.road)||!validFlight(r.flightSettings)||!money(r.stake)||!money(r.factor)||!money(r.reward)||BigInt(r.stake)*BigInt(r.factor)/100n!==BigInt(r.reward)||String(BigInt(r.reward)-BigInt(r.stake))!==r.net||tx.get(r.id+'-bet')?.amount!==String(-BigInt(r.stake))||tx.get(r.id+'-reward')?.amount!==r.reward)throw Error('Historique parcours invalide');}}
}
