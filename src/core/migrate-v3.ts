import {duplicate,defaultSettings,type Profile} from "./profile.ts";
import {prism,difficulty} from "../machines/prism-v3/config.ts";
export function migrateV3(input:Profile):Profile{
 const p=duplicate(input);
 p.settings={...defaultSettings,...p.settings};
 if(p.free&&(p.free.machine!==prism.id||p.free.profile!==difficulty.id)){
  p.free={...p.free,machine:prism.id,profile:difficulty.id,levels:Array.from({length:7},()=>Array(7).fill(0))};
 }
 return p;
}
