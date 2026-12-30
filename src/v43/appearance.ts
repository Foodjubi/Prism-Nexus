export type ThemeId="standard"|"volcanic"|"snow"|"ocean";
export type Palette={surface:string;raised:string;deep:string;ink:string;muted:string;border:string;accent:string;highlight:string;positive:string;negative:string};
export const palettes:Record<ThemeId,Palette>={
 standard:{surface:"#f6f7f5",raised:"#e7ebea",deep:"#263137",ink:"#20282c",muted:"#56656b",border:"#a9b5b6",accent:"#b59758",highlight:"#ffffff",positive:"#27664d",negative:"#823f3e"},
 volcanic:{surface:"#261915",raised:"#4a2c22",deep:"#160d0a",ink:"#fff1df",muted:"#e2bda5",border:"#b9633b",accent:"#ff9956",highlight:"#ffcca5",positive:"#b3edb7",negative:"#ffb0ac"},
 snow:{surface:"#e3f2f8",raised:"#c9e2ef",deep:"#244960",ink:"#13374d",muted:"#345d76",border:"#82aec5",accent:"#357da6",highlight:"#ffffff",positive:"#175d4a",negative:"#8a3545"},
 ocean:{surface:"#12363e",raised:"#24525a",deep:"#08272e",ink:"#e6fff9",muted:"#a9d8d6",border:"#4d9da2",accent:"#7fdfd6",highlight:"#a5fff2",positive:"#a2efc9",negative:"#ffb8be"}
};
// Existing screens retain their semantic colors and layout; neutral legacy chrome
// is resolved centrally. Deliberate illustrations and game-symbol colors are untouched.
const neutrals=new Set(["#fff","white","#ffffff","#f5f5f2","#fafaf9","#f4f4f2","#f7f7f5","#fdfdfa","#edf0ef","#edf1ef","#dfe5e3","#e4e9e9","#dce4e1","#dfe4e2","#e6e9e7","#e9e3cf","#ffffffeb","#ffffffed","#ffffffe9","#ffffffee","#ffffffdd","rgba(255,255,255,.92)","#fafafa","#f0f1ef","#e2e5e3","#dfe1e0","#e4ece9","#e3e7e5","#f0f3f2"]);
const ink=new Set(["#1d2226","#20313b","#182225","#31373d","#323e40","#263137","#333","#222","black","#000","#000000"]);
const muted=new Set(["#56656b","#697076","#9ba0a3","#66747a","#666","#555"]);
const borders=new Set(["#d5d7d6","#9ca0a0","#aab0b1","#9eaeae","#b9c3c4","#a5adad","#bac0c2","#ccc","#ddd","#aaa"]);
export function themeColor(id:ThemeId,key:string,value:unknown):unknown{
 if(id==="standard"||typeof value!=="string")return value;const t=palettes[id],v=value.toLowerCase();
 if(key==="color"){if(ink.has(v))return t.ink;if(muted.has(v))return t.muted;if(v==="#27664d")return t.positive;if(v==="#823f3e")return t.negative;return value;}
 if(key.toLowerCase().includes("border")&&borders.has(v))return t.border;
 if(key==="backgroundColor"){if(["#dfe5e3","#e4e9e9","#dce4e1","#dfe4e2","#e6e9e7","#e2e5e3","#dfe1e0","#e3e7e5","#e4ece9","#edf0ef","#edf1ef","#f0f1ef"].includes(v))return t.raised;if(neutrals.has(v))return t.surface;if(ink.has(v))return t.deep;if(["#28343d","#164553","#344750","#51493e","#3b4851","#252a2be8"].includes(v))return t.deep;if(v==="#f8dedb")return t.raised;}
 return value;
}

/** WCAG contrast calculation for opaque palette tokens; material overlays are decorative. */
export function contrastRatio(a:string,b:string):number {
 const linear=(v:number)=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
 const lum=(hex:string)=>{if(!/^#[0-9a-f]{6}$/i.test(hex))throw Error("Couleur opaque requise");const c=[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255));return .2126*c[0]+.7152*c[1]+.0722*c[2]};
 const l=lum(a),r=lum(b); return (Math.max(l,r)+.05)/(Math.min(l,r)+.05);
}
export function contrastInk(background:string) {return contrastRatio("#ffffff",background)>=contrastRatio("#000000",background)?"#ffffff":"#000000";}
export const materialPolicy=(simplified:boolean)=>simplified?{textures:false,shadow:false,overlayOpacity:0}:{textures:true,shadow:true,overlayOpacity:.18};
