import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultOffline,prepareOffline,validateOffline,publishOffline,adminReserve} from '../src/v51/config.ts';
import {createV4Profile,assertV4,spinWheel} from '../src/v4/state.ts';
import {seededRandom} from '../src/engine/random.ts';
import {spinPhysical} from '../src/v5/cascades.ts';
import {startJourney,advanceChicken,finishFlight,journeysFor,flightDeadline,flightBound} from '../src/v5/journey.ts';
import {localPlinkoConfig} from '../src/v5/plinko.ts';
import {readFileSync} from 'node:fs';
const profile=()=>prepareOffline(createV4Profile('Local','local',1));
test('offline migration preserves balances, identity and receipts; all games locally available',()=>{
 const p=createV4Profile('Local','local',1),old=structuredClone(p);const migrated=prepareOffline(p);
 assert.equal(migrated.balance,old.balance);assert.equal(migrated.id,old.id);assert.deepEqual(migrated.transactions,old.transactions);
 assert.ok(migrated.offline!.arcade.catalog.every(x=>x.available));assertV4(migrated);assertV4(JSON.parse(JSON.stringify(migrated)));
});
test('local config validates probabilities before publication; revisions and active settings independent',()=>{
 const p=profile(),draft=structuredClone(p.offline!);draft.ocean.wave.chance=10000;assert.throws(()=>validateOffline(draft));
 const next=structuredClone(p.offline!);next.flight.periodMs=3000;next.chicken.probabilitiesPpm[0]=1000000;publishOffline(p,next);
 assert.equal(p.offline!.revision,2);assert.equal(p.offline!.flight.periodMs,3000);assert.equal(p.offline!.crystal.version,'5.1.0-offline-2');assert.ok(adminReserve(p)>=100000000n);
});
test('Ocean fresh Scatter and new balls never share a generation sequence; every ball collected once',()=>{
 const c=defaultOffline().ocean;let scatterFrames=0,waveFrames=0;
 for(let i=1;i<=2000;i++){const r=spinPhysical(c,1000n,seededRandom(i));for(const f of r.frames){assert.ok(!(f.freshScatterIds?.length&&f.wave.length));if(f.freshScatterIds?.length)scatterFrames++;if(f.wave.length)waveFrames++;
 for(const d of f.wave){assert.equal(d.displaced.kind,'gem');assert.equal(f.board[d.at.row][d.at.col].id,d.object.id);assert.ok(f.collected.some(x=>x.object.id===d.object.id));}}
 assert.equal(new Set(r.collectedIds).size,r.collectedIds.length);assert.equal(r.waveValues.length,r.collectedIds.length);
 if(r.groups.length===0)assert.equal(r.reward,'0');}
 assert.ok(scatterFrames>0);assert.ok(waveFrames>scatterFrames);
});
test('Ocean deferred guaranteed wave after real Scatter on a quiescent grid',()=>{
 const c=defaultOffline().ocean;const board=Array.from({length:c.rows},(_,r)=>Array.from({length:c.cols},(_,col)=>c.symbols[(r+2*col)%6].id));board[4][5]='scatter';
 const r=spinPhysical(c,1000n,seededRandom(17),{fixture:board});assert.equal(r.frames[0].phase,'scatter-rest');assert.equal(r.frames[0].wave.length,0);assert.ok(r.frames[1].wave.length>=1);
 assert.ok(r.frames[1].before.flat().some(x=>x.kind==='scatter'));
});
test('road saves each step before presentation; double taps rejected; exact x10',()=>{
 let p=profile();p.offline!.chicken.probabilitiesPpm.fill(1000000);p=startJourney(p,'chicken-wheel',1000n,false,seededRandom(1),'road',2).profile;
 for(let i=0;i<10;i++){const r=advanceChicken(p,'road',i,{next:()=>0},3+i);p=JSON.parse(JSON.stringify(r.profile));assert.throws(()=>advanceChicken(p,'road',i,{next:()=>0},3+i));assertV4(p);}
 const r=journeysFor(p).records['chicken-wheel'].at(-1)!;assert.equal(r.reward,'10000');assert.equal(r.factor,'1000');assert.equal(p.transactions.filter(x=>x.id==='road-reward').length,1);assert.equal(p.balance,'1009000');
});
test('road failure settled once with pinned chance; practice leaves wallet unchanged',()=>{
 let p=profile();p.offline!.chicken.probabilitiesPpm[0]=0;p=startJourney(p,'chicken-wheel',1000n,false,seededRandom(1),'failure',2).profile;
 p.offline!.chicken.probabilitiesPpm[0]=1000000;const r=advanceChicken(p,'failure',0,{next:()=>0},3);assert.equal(journeysFor(r.profile).records['chicken-wheel'].at(-1)!.reward,'0');assertV4(r.profile);
 p=profile();const before=p.balance;p.offline!.chicken.probabilitiesPpm[0]=0;p=startJourney(p,'chicken-wheel',0n,true,seededRandom(1),'practice',2).profile;
 p=advanceChicken(p,'practice',0,{next:()=>0},3).profile;assert.equal(p.balance,before);assertV4(p);
});
test('flight locally configured settings pinned; resumed cashout uses old period',()=>{
 let p=profile();p.offline!.flight.periodMs=4000;p=startJourney(p,'sky-flight',1000n,false,{next:()=>0},'flight',10).profile;
 p.offline!.flight.periodMs=8000;const r=finishFlight(JSON.parse(JSON.stringify(p)),'sky-flight','flight',2010,true);assert.equal(r.record.factor,'150');assert.equal(r.record.reward,'1500');assertV4(r.profile);
 assert.ok(flightDeadline(flightBound(),4000)>0);
});
test('wheel uses local configured amounts and cooldown; Plinko keeps approved 16/12',()=>{
 const p=profile();p.offline!.wheel[0].reward='123456';const r=spinWheel(p,{next:()=>0},'wheel',100);assert.equal(r.record.reward,'123456');assert.throws(()=>spinWheel(r.profile,{next:()=>0},'repeat',101));assertV4(r.profile);
 assert.equal(localPlinkoConfig(p).rows,16);p.settings.plinkoRows=12;assert.equal(localPlinkoConfig(p).rows,12);
});
test('native release manifest explicitly removes internet and network state permissions',()=>{
 const manifest=readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
 for(const name of ['INTERNET','ACCESS_NETWORK_STATE'])assert.match(manifest,new RegExp('android:name="android.permission.'+name+'" tools:node="remove"'));
});
