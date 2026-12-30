import {crystal,abyss,validateConfig,type GameConfig,type MachineId} from '../v4/config.ts';
import type {RandomProvider} from '../engine/types.ts';
import {uniformInt} from './cascades.ts';
export const PHYSICAL_VERSION='5.0.0-physical-1';
export const isPhysical=(c:GameConfig)=>c.version===PHYSICAL_VERSION||(c.version.startsWith('5.0.0-physical-')||c.version.startsWith('5.1.0-offline-'));
/** Validated provisional V5 barèmes, independent of production V4.3 configs. */
const withValues=(source:GameConfig,values:number[],title:string):GameConfig=>{
 const c=structuredClone(source);c.version=PHYSICAL_VERSION;c.name=title;c.symbols=c.symbols.map((s,i)=>({...s,baseBps:values[i]}));
 if(c.id==='crystal-rush')c.bonus.free=structuredClone(c.bonus.paid);else c.wave.chance=1000000;
 return validateConfig(c);
};
export const physicalConfigs:Record<MachineId,GameConfig>={
 'crystal-rush':withValues(crystal,[44,70,174,261,870,1740,8700,17400,0],'Crystal Rush'),
 'abyssal-surge':withValues(abyss,[20,29,58,121,288,576,0],'Ocean Rush'),
};
export const fusionPhysicalConfig=withValues(crystal,[21,33,83,124,414,828,4140,8280,0],'Crystal Fusion');
export const fusionFactors=[{bps:10000,weight:600000},{bps:15000,weight:200000},{bps:20000,weight:100000},{bps:40000,weight:100000}] as const;
export function fusionSum(factors:number[],distribution:readonly {bps:number;weight:number}[]=fusionFactors):bigint {
 if(factors.length!==3||factors.some(f=>!distribution.some(x=>x.bps===f)))throw Error('Invalid Fusion factors');
 return factors.reduce((sum,f)=>sum+(f===10000?0n:BigInt(f)),0n)||10000n;
}
export function drawFusion(rng:RandomProvider,distribution:readonly {bps:number;weight:number}[]=fusionFactors){return Array.from({length:3},()=>{let x=uniformInt(rng,1000000);for(const factor of distribution){x-=factor.weight;if(x<0)return factor.bps;}throw Error('Invalid Fusion distribution')});}
