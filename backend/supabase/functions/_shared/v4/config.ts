export type MachineId = "crystal-rush" | "abyssal-surge";
export type Rarity = "Commune" | "Rare" | "Épique" | "Légendaire" | "Spécial";
export interface Gem {
  id:string; name:string; oceanName?:string; asset:string; oceanAsset?:string;
  rarity:Rarity; weight:number; baseBps:number;
}
export interface GameConfig {
  id:MachineId; version:string; name:string; rows:number; cols:number; minimum:number;
  detection:"orthogonal"|"anywhere"; symbols:Gem[]; tiers:[number,number][];
  bet:{min:string;max:string;presets:string[]}; animationMs:number;
  bonus:{paid:[number,number][];free:[number,number][]};
  position:{initial:string;factor:string;cap:string|null};
  wave:{chance:number;counts:{value:number;weight:number}[];values:{value:number;weight:number}[]};
}
export const PROBABILITY=1_000_000;
const bet={min:"1000",max:"100000",presets:["1000","2500","5000","10000","25000","50000","100000"]};
const position={initial:"2",factor:"2",cap:null};
const wave={chance:100000,counts:[{value:1,weight:600000},{value:2,weight:300000},{value:3,weight:100000}],values:[2,5,10,25,50,100,250,500,1000].map((value,i)=>({value,weight:[700000,200000,70000,20000,8000,1500,400,90,10][i]}))};
const gem=(id:string,name:string,asset:string,rarity:Rarity,weight:number,baseBps:number,oceanName?:string,oceanAsset?:string):Gem=>({id,name,asset,rarity,weight,baseBps,oceanName,oceanAsset});
export const crystal:GameConfig={
 id:"crystal-rush",version:"4.0.0-1",name:"Crystal Rush",rows:7,cols:7,minimum:5,detection:"orthogonal",bet,animationMs:500,position,wave,
 symbols:[
  gem("ruby","Rubis","ruby","Commune",298500,300),gem("sapphire","Saphir","sapphire","Commune",248750,480),
  gem("emerald","Émeraude","emerald","Rare",159200,1200),gem("amethyst","Améthyste","amethyst","Rare",119400,1800),
  gem("topaz","Topaze","topaz","Épique",79600,6000),gem("diamond","Diamant","diamond","Épique",59700,12000),
  gem("opal","Opale","opal","Légendaire",19900,60000),gem("alexandrite","Alexandrite","alexandrite","Légendaire",9950,120000),
  gem("scatter","Scatter","scatter","Spécial",5000,0)],
 tiers:[[5,2],[6,3],[7,5],[8,8],[9,12],[10,20],[12,36],[15,80],[20,200],[30,500],[40,1000]],
 bonus:{paid:[[3,10],[4,15],[5,20],[6,25],[7,30]],free:[]},
};
export const abyss:GameConfig={
 id:"abyssal-surge",version:"4.0.0-1",name:"Abyssal Surge",rows:5,cols:6,minimum:8,detection:"anywhere",bet,animationMs:500,position,wave,
 symbols:[
  gem("quartz","Quartz","quartz","Commune",217800,110,"Poisson","fish"),
  gem("aquamarine","Aigue-marine","aquamarine","Commune",198000,160,"Hippocampe","seahorse"),
  gem("jade","Jade","jade","Rare",178200,320,"Poulpe","octopus"),
  gem("citrine","Citrine","citrine","Rare",158400,670,"Tortue","turtle"),
  gem("onyx","Onyx","onyx","Épique",138600,1600,"Requin","shark"),
  gem("nacre","Nacre","nacre","Légendaire",99000,3200,"Baleine","whale"),
  gem("scatter","Sceau abyssal","abyss-scatter","Spécial",10000,0,"Sceau océanique","abyss-scatter")],
 tiers:[[8,2],[9,3],[10,4],[11,6],[12,10],[15,24],[20,60],[25,200]],
 bonus:{paid:[[4,15]],free:[[3,5]]},
};
export const machines:Record<MachineId,GameConfig>={"crystal-rush":crystal,"abyssal-surge":abyss};
export const gameIds=Object.keys(machines) as MachineId[];
export const assets=new Set(["ruby","sapphire","emerald","amethyst","topaz","diamond","opal","alexandrite","scatter","quartz","aquamarine","jade","citrine","onyx","nacre","abyss-scatter","fish","seahorse","octopus","turtle","shark","whale"]);
export function validateConfig(c:GameConfig):GameConfig {
 const fail=(msg:string):never=>{throw Error("Configuration invalide : "+msg)};
 const integer=(n:unknown,min:number,max:number)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=max;
 const text=(x:unknown,max=80)=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
 const amount=(x:unknown)=>typeof x==="string"&&/^\d{1,100}$/.test(x);
 if(!c||!gameIds.includes(c.id)||!text(c.name)||!text(c.version)||!integer(c.rows,3,12)||!integer(c.cols,3,12)||!integer(c.minimum,2,c.rows*c.cols)||!["orthogonal","anywhere"].includes(c.detection)||!integer(c.animationMs,0,2000))fail("dimensions / identification");
 if(!Array.isArray(c.symbols)||c.symbols.length<3||c.symbols.length>32||new Set(c.symbols.map(s=>s.id)).size!==c.symbols.length)fail("symboles");
 if(c.symbols.filter(s=>s.id==="scatter").length!==1||c.symbols.some(s=>!text(s.id,40)||!text(s.name)||!integer(s.weight,1,PROBABILITY)||!integer(s.baseBps,0,1000000000)||!assets.has(s.asset)||s.oceanAsset&&!assets.has(s.oceanAsset)||!["Commune","Rare","Épique","Légendaire","Spécial"].includes(s.rarity)||((s.id==="scatter")!==(s.baseBps===0))))fail("poids, asset ou gain");
 if(c.symbols.reduce((sum,s)=>sum+s.weight,0)!==PROBABILITY)fail("total des probabilités");
 if(!c.bet||!amount(c.bet.min)||!amount(c.bet.max)||BigInt(c.bet.min)<1n||BigInt(c.bet.max)<BigInt(c.bet.min)||!Array.isArray(c.bet.presets)||!c.bet.presets.length||c.bet.presets.length>20||c.bet.presets.some(v=>!amount(v)||BigInt(v)<BigInt(c.bet.min)||BigInt(v)>BigInt(c.bet.max))||new Set(c.bet.presets).size!==c.bet.presets.length)fail("mise");
 const table=(a:[number,number][],lo:number,hi:number,vmin:number,vmax:number)=>Array.isArray(a)&&a.length<=144&&a.every(([k,v],i)=>integer(k,lo,hi)&&integer(v,vmin,vmax)&&(i===0||k>a[i-1][0]));
 if(!table(c.tiers,c.minimum,c.rows*c.cols,1,10000000)||c.tiers[0]?.[0]!==c.minimum||c.tiers.some(([,v],i)=>i&&v<c.tiers[i-1][1])||!c.bonus||!table(c.bonus.paid,1,c.rows*c.cols,1,100)||!table(c.bonus.free,1,c.rows*c.cols,1,100))fail("paliers");
 if(!c.position||!amount(c.position.initial)||!amount(c.position.factor)||BigInt(c.position.initial)<2n||BigInt(c.position.factor)<2n||(c.position.cap!==null&&(!amount(c.position.cap)||BigInt(c.position.cap)<BigInt(c.position.initial))))fail("multiplicateurs");
 const dist=(d:{value:number;weight:number}[],mi:number,ma:number)=>Array.isArray(d)&&d.length>0&&d.length<=100&&d.every(x=>integer(x.value,mi,ma)&&integer(x.weight,1,PROBABILITY))&&new Set(d.map(x=>x.value)).size===d.length&&d.reduce((s,x)=>s+x.weight,0)===PROBABILITY;
 if(!c.wave||!integer(c.wave.chance,0,PROBABILITY)||!dist(c.wave.counts,1,12)||!dist(c.wave.values,2,1000000))fail("vagues");
 if(c.id==="crystal-rush"&&c.detection!=="orthogonal"||c.id==="abyssal-surge"&&c.detection!=="anywhere")fail("stratégie incompatible");
 return c;
}
export function lookup(table:[number,number][],n:number){let out=0;for(const [k,v] of table)if(n>=k)out=v;return out;}
