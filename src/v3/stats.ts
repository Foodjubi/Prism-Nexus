import type {Profile,TurnRecord} from "../core/profile.ts";
import {prism} from "../machines/prism-v3/config.ts";
export const turnMax=(t:TurnRecord)=>t.result.maxMultiplier??t.result.frames.flatMap(f=>f.groups).reduce((max,g)=>BigInt(g.multiplierNumerator)/BigInt(g.multiplierDenominator)>max?BigInt(g.multiplierNumerator)/BigInt(g.multiplierDenominator):max,1n).toString();
export function statistics(p:Profile,legacy=false){
 const turns=legacy?p.turns:p.turns.filter(t=>t.machine===prism.id);
 const appearances:Record<string,number>={},groupsBy:Record<string,number>={};let free=0,positive=0,cascades=0,maxCascade=0,groups=0,groupCells=0,largestGroup=0,scatters=0,bonuses=0,freeAwarded=0,max=1n,staked=0n,paid=0n;
 for(const t of turns){if(t.free)free++;const r=t.result;const debit=BigInt(t.debit),gain=BigInt(r.reward);staked+=debit;paid+=gain;if(gain>debit)positive++;
 cascades+=r.frames.length;maxCascade=Math.max(maxCascade,r.frames.length);scatters+=r.scatters??r.finalGrid.flat().filter(x=>x==="scatter").length;if(r.freeAwarded){bonuses++;freeAwarded+=r.freeAwarded;}
 const m=BigInt(turnMax(t));if(m>max)max=m;
 const a=r.appearances??Object.fromEntries(prism.symbols.map(s=>[s.id,(r.initialGrid??r.frames[0]?.grid??r.finalGrid).flat().filter(x=>x===s.id).length]));
 for(const [k,v] of Object.entries(a))appearances[k]=(appearances[k]??0)+v;
 for(const f of r.frames)for(const g of f.groups){groups++;groupCells+=g.cells.length;largestGroup=Math.max(largestGroup,g.cells.length);groupsBy[g.symbol]=(groupsBy[g.symbol]??0)+1;}
 }
 return {turns:turns.length,free,positive,cascades,maxCascade,averageCascades:turns.length?cascades/turns.length:0,groups,groupCells,largestGroup,averageGroup:groups?groupCells/groups:0,scatters,bonuses,freeAwarded,maxMultiplier:max.toString(),staked,paid,net:paid-staked,appearances,groupsBy,totalAppearances:Object.values(appearances).reduce((a,b)=>a+b,0)};
}
