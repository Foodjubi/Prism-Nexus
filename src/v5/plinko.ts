import {defaultArcade,validatePlinko,type PlinkoConfig} from '../v42/config.ts';
import type {Profile} from '../core/profile.ts';
export const plinko12Bps=[250000,80000,30000,16000,9000,4500,3000,4500,9000,16000,30000,80000,250000];
export function localPlinkoConfig(p:Profile,limit?:number):PlinkoConfig {
 const rows=p.settings.plinkoRows??16,legacy=defaultArcade.plinko;
 if(p.offline){const c=rows===12?p.offline.plinko12:p.offline.plinko16;return validatePlinko({...c,maxActive:Math.min(c.maxActive??50,p.settings.quality==='standard'?20:50,limit??50)});}
 return validatePlinko({...legacy,rows,rightPpm:Array(rows).fill(500000),multipliersBps:rows===12?[...plinko12Bps]:[...legacy.multipliersBps],intervalMs:300,maxActive:Math.min(p.settings.quality==='standard'?20:50,limit??50)});
}
