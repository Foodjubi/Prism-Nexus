import {catalogueCategories,type CatalogueCategory} from "../v5/catalog.ts";
import {defaultExpansion,validateExpansion,expansionIds,type ExpansionId,type ExpansionConfig} from "../v43/games.ts";
export type Category=CatalogueCategory;
export type GameKey="crystal-rush"|"abyssal-surge"|"plinko"|"wheel"|ExpansionId;
export type PackId="volcanic"|"snow"|"ocean";
export type PlinkoConfig={rows:number;rightPpm:number[];multipliersBps:number[];durationMs:number;maxActive?:number;intervalMs?:number;bet:{min:string;max:string;presets:string[]}};
export type ArcadeConfig={id:"arcade-v42";version:string;plinko:PlinkoConfig;expansion?:ExpansionConfig;cosmeticPrices?:Record<string,string>;catalog:{id:GameKey;category:Category;available:boolean}[];packs:{id:PackId;price:string;available:boolean;content:string[]}[]};
export const cosmeticPriceDefaults:Record<string,string>={"frame-silver":"50000","banner-marble":"100000","title-explorer":"150000","badge-prism":"200000",aura:"900000",nova:"1500000",ice:"500000",pulse:"700000","board-aurora":"1200000","board-solar":"1300000","gem-frost":"1000000","gem-lunar":"1600000","effect-stardust":"2000000","effect-pulse":"1700000","button-plasma":"850000","button-violet":"850000","background-nebula":"1100000","background-aqua":"1100000"};
const baseContent=["landscape","symbols","controls","particles","sound","victory","plinko-board","plinko-ball"];
export const defaultArcade:ArcadeConfig={id:"arcade-v42",version:"4.3.0-1",expansion:defaultExpansion,cosmeticPrices:cosmeticPriceDefaults,plinko:{rows:16,rightPpm:Array(16).fill(500000),multipliersBps:[500000,150000,70000,30000,17000,12000,8000,5500,4000,5500,8000,12000,17000,30000,70000,150000,500000],durationMs:2250,maxActive:5,intervalMs:420,bet:{min:"1000",max:"100000",presets:["1000","2500","5000","10000","25000","50000","100000"]}},catalog:[{id:"crystal-rush",category:"machines",available:true},{id:"abyssal-surge",category:"machines",available:true},{id:"plinko",category:"machines",available:true},...expansionIds.map(id=>({id,category:"machines" as const,available:true})),{id:"wheel",category:"events",available:true}],packs:[{id:"volcanic",price:"1800000",available:true,content:[...baseContent]},{id:"snow",price:"1800000",available:true,content:[...baseContent]},{id:"ocean",price:"2500000",available:true,content:[...baseContent]}]};
export const packIds:PackId[]=["volcanic","snow","ocean"];
export const gameKeys:GameKey[]=["crystal-rush","abyssal-surge","plinko","wheel",...expansionIds];
export const categories:Category[]=[...catalogueCategories];
export const packContent=baseContent;
const integer=(x:unknown,a:number,b:number)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=a&&x<=b;
const amount=(x:unknown)=>typeof x==="string"&&/^\d{1,40}$/.test(x);
export function validatePlinko(c:PlinkoConfig):PlinkoConfig{
 if(!c||!integer(c.rows,6,16)||!Array.isArray(c.rightPpm)||c.rightPpm.length!==c.rows||!c.rightPpm.every(x=>integer(x,0,1000000))||!Array.isArray(c.multipliersBps)||c.multipliersBps.length!==c.rows+1||!c.multipliersBps.every(x=>integer(x,0,10000000))||!integer(c.durationMs,400,8000))throw Error("Configuration Plinko invalide");
 if(c.maxActive!==undefined&&!integer(c.maxActive,1,50)||c.intervalMs!==undefined&&!integer(c.intervalMs,300,2000))throw Error("Cadence Plinko invalide");
 const b=c.bet;if(!b||!amount(b.min)||!amount(b.max)||BigInt(b.min)<1n||BigInt(b.max)<BigInt(b.min)||!Array.isArray(b.presets)||b.presets.length<1||b.presets.length>20||b.presets.some(x=>!amount(x)||BigInt(x)<BigInt(b.min)||BigInt(x)>BigInt(b.max))||new Set(b.presets).size!==b.presets.length)throw Error("Mises Plinko invalides");
 return c;
}
export function validateArcade(c:ArcadeConfig):ArcadeConfig{
 if(!c||c.id!=="arcade-v42"||typeof c.version!=="string"||!c.version||c.version.length>100)throw Error("Version du catalogue invalide");
 validatePlinko(c.plinko);if(c.cosmeticPrices&&Object.entries(c.cosmeticPrices).some(([id,price])=>!Object.hasOwn(cosmeticPriceDefaults,id)||!amount(price)))throw Error("Prix cosmétique invalide");if(c.expansion)validateExpansion(c.expansion);
 if(!Array.isArray(c.catalog)||c.catalog.length!==(c.expansion?gameKeys.length:4)||new Set(c.catalog.map(x=>x.id)).size!==c.catalog.length||["crystal-rush","abyssal-surge","plinko","wheel"].some(id=>!c.catalog.some(x=>x.id===id))||!!c.expansion&&expansionIds.some(id=>!c.catalog.some(x=>x.id===id))||!c.expansion&&c.catalog.some(x=>expansionIds.includes(x.id as ExpansionId))||c.catalog.some(x=>!gameKeys.includes(x.id)||!categories.includes(x.category)||typeof x.available!=="boolean"))throw Error("Catégories invalides");
 if(!Array.isArray(c.packs)||c.packs.length!==packIds.length||new Set(c.packs.map(x=>x.id)).size!==packIds.length||c.packs.some(x=>!packIds.includes(x.id)||!amount(x.price)||typeof x.available!=="boolean"||!Array.isArray(x.content)||!x.content.length||new Set(x.content).size!==x.content.length||x.content.some(y=>!baseContent.includes(y))))throw Error("Packs invalides");
 return c;
}

export function upgradeArcade(c:ArcadeConfig):ArcadeConfig{validateArcade(c);if(c.expansion)return c;return validateArcade({...c,version:c.version+"-v43",expansion:defaultExpansion,cosmeticPrices:cosmeticPriceDefaults,catalog:[...c.catalog,...expansionIds.map(id=>({id,category:"machines" as const,available:true}))],packs:c.packs.map(p=>p.id==="ocean"?{...p,content:[...new Set([...p.content,"plinko-board","plinko-ball"])]}:p)})}
