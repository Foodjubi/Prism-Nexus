import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crystal,abyss,type GameConfig} from '../src/v4/config.ts';
import {spinPhysical,emptyPositions,fallPhysical,type PhysicalSymbol} from '../src/v5/cascades.ts';
import {seededRandom} from '../src/engine/random.ts';
import type {Grid,RandomProvider} from '../src/engine/types.ts';
const config=(c:GameConfig)=>structuredClone(c);
const board=(c:GameConfig):Grid=>Array.from({length:c.rows},(_,r)=>Array.from({length:c.cols},(_,col)=>c.symbols[(r+2*col)%(c.symbols.length-1)].id));
function samples(c:GameConfig, prefix:number[]=[]):RandomProvider{
 const choices=c.symbols.filter(g=>g.id!=='scatter');let offset=0;const mids=choices.map(g=>{const x=offset+Math.floor(g.weight/2);offset+=g.weight;return x});let i=0;
 return {next:()=>((prefix.length?prefix.shift()!:mids[i++%mids.length])+.5)/4294967296};
}
const fixtureGroup=(c:GameConfig)=>{const g=board(c);for(let col=0;col<5;col++)g[0][col]='ruby';return g;};
test('physical retained symbols keep IDs and travel down their column',()=>{
 const a=(id:string):PhysicalSymbol=>({id,symbol:'ruby',kind:'gem'});const g=[[a('a'),a('b')],[a('c'),a('d')],[a('e'),a('f')]];let i=0;
 const r=fallPhysical(g,new Set(['c','e']),()=>a('new'+i++));assert.equal(r.after[2][0].id,'a');const m=r.moves.find(x=>x.object.id==='a')!;assert.deepEqual(m.from,{row:0,col:0});assert.deepEqual(m.to,{row:2,col:0});assert.equal(m.fresh,false);assert.equal(r.moves.filter(x=>x.fresh).length,2);
});
test('Crystal positions pay the new factor on the first winning group and apply Fusion once',()=>{
 const c=config(crystal),fixture=fixtureGroup(c),r=spinPhysical(c,10000n,samples(c),{fixture,fusionBps:'75000'});
 const first=r.groups[0],n=BigInt(first.size);assert.equal(first.symbol,'ruby');assert.equal(first.positionMultiplier,String(2n*n));assert.equal(first.fusionBps,'75000');assert.equal(BigInt(first.reward),BigInt(first.base)*2n*n*75n/10n);
 assert.equal(r.frames[0].positionsBefore[0][0],'0');assert.equal(r.frames[0].positionsAfter[0][0],'2');assert.equal(new Set(first.ids).size,first.size);assert.ok(r.frames[0].moves.every(m=>!m.fresh||m.from.row<0));
});
test('BigInt case factors remain exact well beyond Number.MAX_SAFE_INTEGER',()=>{
 const c=config(crystal),fixture=fixtureGroup(c),pos=emptyPositions(c);for(let col=0;col<5;col++)pos[0][col]=String(2n**100n);
 const r=spinPhysical(c,10000n,samples(c),{fixture,free:true,positions:pos});const m=BigInt(r.groups[0].positionMultiplier);assert.ok(m>=5n*2n**101n);assert.match(r.reward,/^\d+$/);assert.equal(pos[0][0],String(2n**100n));
});
test('physical Scatters award every threshold, remove only real IDs and permit bonus retrigger',()=>{
 const c=config(crystal);c.bonus.free=structuredClone(c.bonus.paid);
 for(let n=0;n<=8;n++){const fixture=board(c);for(let i=0;i<n;i++)fixture[Math.floor(i/7)][i%7]='scatter';const r=spinPhysical(c,10000n,samples(c),{fixture,free:true});const expect=n<3?0:n>=7?30:10+(n-3)*5;
  assert.equal(r.freeAwarded,expect,`${n} scatters`);assert.equal(r.scatters,n);if(expect){const f=r.frames[0];assert.equal(f.triggerIds.length,n);assert.ok(f.triggerIds.every(id=>f.before.flat().some(o=>o.id===id&&o.kind==='scatter')));assert.ok(f.triggerIds.every(id=>f.after.flat().every(o=>o.id!==id)));assert.equal(r.frames.filter(x=>x.award>0).length,1);}}
});
test('same physical scatters never trigger twice in one spin, even if replaced by new scatters',()=>{
 const c=config(crystal),fixture=board(c);for(let i=0;i<3;i++)fixture[0][i]='scatter';const r=spinPhysical(c,10000n,samples(c,[999999,999999,999999]),{fixture});assert.equal(r.freeAwarded,10);assert.equal(r.frames.filter(f=>f.award>0).length,1);assert.equal(r.final.flat().filter(o=>o.kind==='scatter').length,3);assert.ok(r.final.flat().filter(o=>o.kind==='scatter').every(o=>!r.frames[0].triggerIds.includes(o.id)));
});
test('Ocean wave occurs on fresh physical scatter, deposits a ball in a real non-scatter cell once',()=>{
 const c=config(abyss);c.wave.counts=[{value:1,weight:1000000}];c.wave.values=[{value:2,weight:1000000}];const fixture=board(c);fixture[4][5]='scatter';
 const r=spinPhysical(c,10000n,samples(c,[0,0,0]),{fixture});const f=r.frames[0];assert.equal(f.wave.length,1);assert.equal(f.wave[0].displaced.kind,'gem');assert.equal(f.board[f.wave[0].at.row][f.wave[0].at.col].kind,'ball');assert.equal(f.collected.length,1);assert.equal(f.collected[0].object.id,f.wave[0].object.id);assert.equal(new Set(r.collectedIds).size,r.collectedIds.length);assert.equal(r.frames.filter(f=>f.wave.length>0).length,1);assert.equal(r.freeAwarded,0);if(r.base==='0')assert.equal(r.reward,'0');
});
test('Ocean nonadjacent groups, physical wave sum and nonretroactive free carry',()=>{
 const c=config(abyss);c.wave.counts=[{value:1,weight:1000000}];c.wave.values=[{value:2,weight:1000000}];const fixture=board(c);fixture[0][0]='nacre';for(const [r,col] of [[0,1],[0,4],[1,0],[1,3],[2,2],[2,5],[3,1],[3,4],[4,2]])fixture[r][col]='quartz';fixture[4][5]='scatter';
 const r=spinPhysical(c,10000n,samples(c,[0,0,0]),{fixture,free:true,carry:'7'});assert.ok(r.groups.some(g=>g.symbol==='quartz'&&g.size>=8));assert.equal(r.multiplier,String(7+r.waveValues.reduce((sum,v)=>sum+Number(v),0)));assert.equal(r.reward,String(BigInt(r.base)*BigInt(r.multiplier)));assert.equal(r.carry,r.multiplier);
 const no=spinPhysical(c,10000n,samples(c,[0,0,0]),{fixture:board(c),free:true,carry:'7'});if(no.base==='0')assert.equal(no.carry,'7');
});
test('seeded trace and headless simulation produce same results',()=>{
 for(const c of [crystal,abyss])for(let n=0;n<40;n++){const a=spinPhysical(c,10000n,seededRandom(n+1)),b=spinPhysical(c,10000n,seededRandom(n+1),{trace:false});assert.equal(a.reward,b.reward);assert.deepEqual(a.final,b.final);assert.deepEqual(a.positions,b.positions);assert.equal(a.freeAwarded,b.freeAwarded);assert.equal(new Set(a.final.flat().map(x=>x.id)).size,c.rows*c.cols);}
});
import {createV4Profile,playV4,configFor,assertV4} from '../src/v4/state.ts';
import {playPhysicalLocal,configForLocal,rechargeFree,rescueRemaining} from '../src/v5/state.ts';
import {physicalConfigs,drawFusion,fusionSum,isPhysical} from '../src/v5/config.ts';
import {transaction} from '../src/core/profile.ts';
test('V5 paid spin debits once, free spin preserves reference and persists, replay refused',()=>{
 const p=createV4Profile('Test','p',1),c=physicalConfigs['crystal-rush'],fixture=board(c);fixture[0][0]=fixture[0][1]=fixture[0][2]='scatter';
 const r=playPhysicalLocal(p,'crystal-rush',1000n,samples(c),'s1',2,fixture);assert.equal(r.profile.v4!.bonuses['crystal-rush']!.remaining,10);assert.equal(r.profile.transactions.filter(x=>x.kind==='bet').length,1);assert.equal(p.balance,'1000000');assertV4(r.profile);assert.throws(()=>playPhysicalLocal(r.profile,'crystal-rush',1000n,samples(c),'s1',3,fixture));
 const resume=JSON.parse(JSON.stringify(r.profile));let next=playPhysicalLocal(resume,'crystal-rush',99999n,samples(c),'free1',3,board(c));assert.equal(next.record.debit,'0');assert.equal(next.record.stake,'1000');assert.equal(next.profile.balance,r.profile.balance);assert.equal(next.profile.v4!.bonuses['crystal-rush']!.remaining,9);assertV4(next.profile);
 for(let i=2;i<=10;i++)next=playPhysicalLocal(next.profile,'crystal-rush',1n,samples(c),'free'+i,i+3,board(c));assert.equal(next.profile.v4!.bonuses['crystal-rush'],undefined);assert.equal(next.profile.transactions.filter(x=>x.id==='s1-session').length,1);assertV4(next.profile);
});
test('old V4 bonus remains pinned to the original engine; new paid rounds use V5',()=>{
 const p=createV4Profile('Test','old',1),g=board(crystal);g[0][0]=g[0][1]=g[0][2]='scatter';const old=playV4(p,'crystal-rush',1000n,samples(crystal),'legacy',2,{initial:g});assert.equal(isPhysical(configForLocal(old.profile,'crystal-rush')),false);const resumed=playPhysicalLocal(old.profile,'crystal-rush',1000n,samples(crystal),'legacyfree',3,board(crystal));assert.equal(resumed.result.physical,undefined);assert.equal(configFor(p,'crystal-rush').version,crystal.version);assert.equal(isPhysical(configForLocal(p,'crystal-rush')),true);
});
test('recharge free is local, below 10, exactly 1000 once per rolling day',()=>{
 const p=createV4Profile('Test','rescue',1);transaction(p,'bet',-999100n,2,'drain');const n=rechargeFree(p,'rescue-1',3);assert.equal(n.balance,'100900');assert.equal(rescueRemaining(n,4),86400000-1);assert.throws(()=>rechargeFree(n,'rescue-2',4));transaction(n,'bet',-100900n,5,'drain2');assert.throws(()=>rechargeFree(n,'rescue-2',86400002));const m=rechargeFree(n,'rescue-2',86400003);assert.equal(m.balance,'100000');assertV4(m);
});
test('Fusion uses additive active factors, all neutral becomes x1',()=>{
 assert.equal(fusionSum([10000,10000,10000]),10000n);assert.equal(fusionSum([15000,20000,40000]),75000n);assert.equal(fusionSum([10000,10000,40000]),40000n);assert.equal(drawFusion(seededRandom(3)).length,3);assert.throws(()=>fusionSum([10000,15000,30000]));
});
