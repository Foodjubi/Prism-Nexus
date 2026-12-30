import {crystalArt} from "../v51/art";
import type {Profile} from "../core/profile";
import {arcadeFor} from "./state";
import type {PackId} from "./config";
import {art} from "../v4/art";
import {useTheme} from "../v43/theme";
export type VisualTheme={id:"standard"|PackId;title:string;dark:string;panel:string;tile:string;alt:string;border:string;accent:string;light:string;particle:string;background?:number;ball:number;fx:"peg"|"snow"|"volcanic"|"bubble";assets?:Record<string,number>;content?:string[]};
const standardBall=require("../../assets/v42/ball.png");
const snowAssets:Record<string,number>={
 "abyss-scatter":require("../../assets/v42/snow-abyss-scatter.png"),
 "alexandrite":require("../../assets/v42/snow-alexandrite.png"),
 "amethyst":require("../../assets/v42/snow-amethyst.png"),
 "aquamarine":require("../../assets/v42/snow-aquamarine.png"),
 "citrine":require("../../assets/v42/snow-citrine.png"),
 "diamond":require("../../assets/v42/snow-diamond.png"),
 "emerald":require("../../assets/v42/snow-emerald.png"),
 "jade":require("../../assets/v42/snow-jade.png"),
 "nacre":require("../../assets/v42/snow-nacre.png"),
 "onyx":require("../../assets/v42/snow-onyx.png"),
 "opal":require("../../assets/v42/snow-opal.png"),
 "quartz":require("../../assets/v42/snow-quartz.png"),
 "ruby":require("../../assets/v42/snow-ruby.png"),
 "sapphire":require("../../assets/v42/snow-sapphire.png"),
 "scatter":require("../../assets/v42/snow-scatter.png"),
 "topaz":require("../../assets/v42/snow-topaz.png"),
};
const volcanicAssets:Record<string,number>={
 "abyss-scatter":require("../../assets/v42/volcanic-abyss-scatter.png"),
 "alexandrite":require("../../assets/v42/volcanic-alexandrite.png"),
 "amethyst":require("../../assets/v42/volcanic-amethyst.png"),
 "aquamarine":require("../../assets/v42/volcanic-aquamarine.png"),
 "citrine":require("../../assets/v42/volcanic-citrine.png"),
 "diamond":require("../../assets/v42/volcanic-diamond.png"),
 "emerald":require("../../assets/v42/volcanic-emerald.png"),
 "jade":require("../../assets/v42/volcanic-jade.png"),
 "nacre":require("../../assets/v42/volcanic-nacre.png"),
 "onyx":require("../../assets/v42/volcanic-onyx.png"),
 "opal":require("../../assets/v42/volcanic-opal.png"),
 "quartz":require("../../assets/v42/volcanic-quartz.png"),
 "ruby":require("../../assets/v42/volcanic-ruby.png"),
 "sapphire":require("../../assets/v42/volcanic-sapphire.png"),
 "scatter":require("../../assets/v42/volcanic-scatter.png"),
 "topaz":require("../../assets/v42/volcanic-topaz.png"),
};
export const themes:Record<VisualTheme["id"],VisualTheme>={
 standard:{id:"standard",title:"Prism",dark:"#252e32",panel:"#b7bebe",tile:"#fdfdfa",alt:"#edf0ef",border:"#aab0b1",accent:"#b59758",light:"#fff3cf",particle:"#ae9864",ball:standardBall,fx:"peg"},
 volcanic:{id:"volcanic",title:"Volcanique",dark:"#351712",panel:"#492720",tile:"#281a17",alt:"#34231e",border:"#bd6435",accent:"#ff8a45",light:"#fff0d6",particle:"#ff8c35",background:require("../../assets/v42/volcanic-landscape.jpg"),ball:require("../../assets/v42/volcanic-ball.png"),fx:"volcanic",assets:volcanicAssets},
 snow:{id:"snow",title:"Enneigé",dark:"#274960",panel:"#b9dbe8",tile:"#eefaff",alt:"#d7eaf3",border:"#86b5cb",accent:"#6bbdde",light:"#f4fdff",particle:"#b4e8ff",background:require("../../assets/v42/snow-landscape.jpg"),ball:require("../../assets/v42/snow-ball.png"),fx:"snow",assets:snowAssets},
 ocean:{id:"ocean",title:"Océan",dark:"#0c4653",panel:"#173f4a",tile:"#1c4c58",alt:"#103c49",border:"#438b98",accent:"#5fc2ce",light:"#d0fff7",particle:"#aafff8",background:require("../../assets/v4/ocean.jpg"),ball:require("../../assets/v43/ocean-ball.png"),fx:"bubble"},
};
export function packTheme(id:PackId,content:string[],game:string):VisualTheme{

 const t=themes[id],has=(key:string)=>content.includes(key);return {...t,content,background:has("landscape")?t.background:undefined,assets:has("symbols")?t.assets:undefined,ball:has("plinko-ball")?t.ball:standardBall,fx:has("sound")?t.fx:"peg",...(!has("controls")&&game!=="plinko"||game==="plinko"&&!has("plinko-board")&&id!=="ocean"?{dark:themes.standard.dark,panel:themes.standard.panel,tile:themes.standard.tile,alt:themes.standard.alt,border:themes.standard.border,accent:themes.standard.accent}:{} )};
}
export const visualTheme=(p:Profile,game:string):VisualTheme=>{
 const id=p.equippedSlots?.theme as PackId|undefined,pack=arcadeFor(p).config.packs.find(x=>x.id===id);
 if(!id||!pack||!p.inventory.includes(id))return themes.standard;
 return packTheme(id,pack.content,game);
};
export function useVisualTheme(p:Profile,game:string):VisualTheme{const {preview}=useTheme();return preview&&preview!=="standard"?packTheme(preview,arcadeFor(p).config.packs.find(x=>x.id===preview)?.content??[],game):preview==="standard"?themes.standard:visualTheme(p,game);}
export function symbolAsset(theme:VisualTheme,base:string,oceanAsset?:string){if(theme.id==="ocean"&&(theme.content?.includes("symbols")??true)&&oceanAsset)return art[oceanAsset];const t=theme.content&&!theme.content.includes("symbols")?"standard":theme.id;return crystalArt[t][base]??theme.assets?.[base]??art[base];}
