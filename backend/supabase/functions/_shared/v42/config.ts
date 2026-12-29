export type Category="machines"|"events"|"tables";
export type GameKey="crystal-rush"|"abyssal-surge"|"plinko"|"wheel";
export type PackId="volcanic"|"snow"|"ocean";
export type PlinkoConfig={rows:number;rightPpm:number[];multipliersBps:number[];durationMs:number;bet:{min:string;max:string;presets:string[]}};
export type ArcadeConfig={id:"arcade-v42";version:string;plinko:PlinkoConfig;catalog:{id:GameKey;category:Category;available:boolean}[];packs:{id:PackId;price:string;available:boolean;content:string[]}[]};
const baseContent=["landscape","symbols","controls","particles","sound","victory","plinko-board","plinko-ball"];
export const defaultArcade:ArcadeConfig={id:"arcade-v42",version:"4.2.0-1",plinko:{rows:16,rightPpm:Array(16).fill(500000),multipliersBps:[500000,150000,70000,30000,17000,12000,8000,5500,4000,5500,8000,12000,17000,30000,70000,150000,500000],durationMs:2250,bet:{min:"1000",max:"100000",presets:["1000","2500","5000","10000","25000","50000","100000"]}},catalog:[{id:"crystal-rush",category:"machines",available:true},{id:"abyssal-surge",category:"machines",available:true},{id:"plinko",category:"machines",available:true},{id:"wheel",category:"events",available:true}],packs:[{id:"volcanic",price:"1800000",available:true,content:[...baseContent]},{id:"snow",price:"1800000",available:true,content:[...baseContent]},{id:"ocean",price:"2500000",available:true,content:["landscape","symbols","controls","particles","sound","victory"]}]};
export const packIds:PackId[]=["volcanic","snow","ocean"];
export const gameKeys:GameKey[]=["crystal-rush","abyssal-surge","plinko","wheel"];
export const categories:Category[]=["machines","events","tables"];
export const packContent=baseContent;
const integer=(x:unknown,a:number,b:number)=>typeof x==="number"&&Number.isSafeInteger(x)&&x>=a&&x<=b;
const amount=(x:unknown)=>typeof x==="string"&&/^\d{1,40}$/.test(x);
export function validatePlinko(c:PlinkoConfig):PlinkoConfig{
 if(!c||!integer(c.rows,6,16)||!Array.isArray(c.rightPpm)||c.rightPpm.length!==c.rows||!c.rightPpm.every(x=>integer(x,0,1000000))||!Array.isArray(c.multipliersBps)||c.multipliersBps.length!==c.rows+1||!c.multipliersBps.every(x=>integer(x,0,10000000))||!integer(c.durationMs,400,8000))throw Error("Configuration Plinko invalide");
 const b=c.bet;if(!b||!amount(b.min)||!amount(b.max)||BigInt(b.min)<1n||BigInt(b.max)<BigInt(b.min)||!Array.isArray(b.presets)||b.presets.length<1||b.presets.length>20||b.presets.some(x=>!amount(x)||BigInt(x)<BigInt(b.min)||BigInt(x)>BigInt(b.max))||new Set(b.presets).size!==b.presets.length)throw Error("Mises Plinko invalides");
 return c;
}
export function validateArcade(c:ArcadeConfig):ArcadeConfig{
 if(!c||c.id!=="arcade-v42"||typeof c.version!=="string"||!c.version||c.version.length>100)throw Error("Version du catalogue invalide");
 validatePlinko(c.plinko);
 if(!Array.isArray(c.catalog)||c.catalog.length!==gameKeys.length||new Set(c.catalog.map(x=>x.id)).size!==gameKeys.length||c.catalog.some(x=>!gameKeys.includes(x.id)||!categories.includes(x.category)||typeof x.available!=="boolean"))throw Error("Catégories invalides");
 if(!Array.isArray(c.packs)||c.packs.length!==packIds.length||new Set(c.packs.map(x=>x.id)).size!==packIds.length||c.packs.some(x=>!packIds.includes(x.id)||!amount(x.price)||typeof x.available!=="boolean"||!Array.isArray(x.content)||!x.content.length||new Set(x.content).size!==x.content.length||x.content.some(y=>!baseContent.includes(y))||x.id==="ocean"&&x.content.some(y=>y.startsWith("plinko"))))throw Error("Packs invalides");
 return c;
}
