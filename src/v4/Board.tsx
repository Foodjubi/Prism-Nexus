import React,{useEffect,useRef} from "react";
import {Animated,View,Text,Image,Platform,Easing,StyleSheet} from "../v43/native";
import type {GravityMove,Grid} from "../engine/types.ts";
import type {GameConfig} from "./config.ts";
import {art} from "./art";
import {themes,symbolAsset,type VisualTheme} from "../v42/art";
import {compact} from "../v3/ui";
export const cellKey=(r:number,c:number)=>r+","+c;
export const tilesFor=(g:Grid,fall=false,prefix=""):GravityMove[]=>g.flatMap((r,row)=>r.map((symbol,col)=>({id:prefix+"initial-"+row+"-"+col,symbol,from:{row:fall?row-g.length:row,col},to:{row,col},fresh:fall})));
function Tile({tile,cell,high,remove,duration,asset,labels,sea,theme,gemColor,effectColor}:{tile:GravityMove;cell:number;high:boolean;remove:boolean;duration:number;asset:number;labels:boolean;sea:boolean;theme:VisualTheme;gemColor?:string;effectColor?:string}){
 const y=useRef(new Animated.Value(tile.from.row)).current,opacity=useRef(new Animated.Value(1)).current,scale=useRef(new Animated.Value(1)).current;
 const native=Platform.OS!=="web";
 useEffect(()=>{const a=Animated.timing(y,{toValue:tile.to.row,duration,easing:Easing.out(Easing.back(.6)),useNativeDriver:native});a.start();return()=>a.stop()},[tile.to.row,tile.from.row,duration,native,y]);
 useEffect(()=>{if(!remove){opacity.setValue(1);scale.setValue(1);return;}const a=Animated.parallel([Animated.timing(opacity,{toValue:0,duration:Math.min(duration,230),useNativeDriver:native}),Animated.timing(scale,{toValue:.25,duration:Math.min(duration,230),useNativeDriver:native})]);a.start();return()=>a.stop();},[remove,duration,native,opacity,scale]);
 return <Animated.View testID={"gem-"+tile.symbol} style={{position:"absolute",left:tile.to.col*cell,width:cell,height:cell,transform:[{translateY:Animated.multiply(y,cell)},{scale}],opacity,alignItems:"center",justifyContent:"center"}}>
  {gemColor&&<View pointerEvents="none" style={{position:"absolute",inset:5,borderRadius:cell*.33,borderWidth:1.5,borderColor:gemColor,backgroundColor:gemColor+"28",shadowColor:gemColor,shadowOpacity:.65,shadowRadius:5,elevation:1}}/>}
  {high&&<View style={{position:"absolute",inset:2,backgroundColor:theme.accent+"70",borderRadius:8,borderWidth:2,borderColor:theme.accent}}/>}
  {tile.symbol==="scatter"&&<View pointerEvents="none" style={{position:"absolute",inset:1,borderRadius:cell*.35,borderColor:"#e2b45d",borderWidth:1,backgroundColor:"#e2b45d22"}}/>}<Image source={asset} resizeMode="contain" fadeDuration={0} style={{width:cell*(tile.symbol==="scatter"?1.13:1.07),height:cell*(tile.symbol==="scatter"?1.13:1.07)}}/>{tile.symbol.startsWith("ball:")&&<Text numberOfLines={1} adjustsFontSizeToFit style={{position:"absolute",color:"#fff",backgroundColor:"#1a2636c9",fontSize:Math.min(15,cell*.29),maxWidth:cell-1,paddingHorizontal:2,fontWeight:"900",borderRadius:3}}>×{tile.symbol.slice(5)}</Text>}
  {remove&&(!!effectColor||theme.id!=="standard"&&(theme.content?.includes("particles")??true))&&Array.from({length:6},(_,i)=><View key={i} style={{position:"absolute",width:3+i%2,height:3+i%2,borderRadius:3,backgroundColor:effectColor??theme.particle,left:cell*(.13+(i*.19)% .78),top:cell*(.12+(i*.27)% .78)}}/>)}
  {(labels||tile.symbol==="scatter")&&!tile.symbol.startsWith("ball:")&&<Text style={{position:"absolute",bottom:0,backgroundColor:"#ffffffdd",fontSize:tile.symbol==="scatter"?Math.max(6,Math.min(9,cell*.15)):8,color:"#182225",fontWeight:"700"}}>{tile.symbol==="scatter"?"SCATTER":tile.symbol.slice(0,2).toUpperCase()}</Text>}
 </Animated.View>
}
export function Board4({config,width,tiles,high,remove,duration,positions,labels,sea,wave,colors,theme=sea?themes.ocean:themes.standard,falling=[]}:{config:GameConfig;width:number;tiles:GravityMove[];high:Set<string>;remove:Set<string>;duration:number;positions:string[][];labels:boolean;sea:boolean;wave:boolean;colors?:{board?:string;gem?:string;effect?:string};theme?:VisualTheme;falling?:number[]}){
 const cell=width/config.cols,height=cell*config.rows,waveAnim=useRef(new Animated.Value(-1)).current,drop=useRef(new Animated.Value(-1)).current;
 useEffect(()=>{if(!falling.length)return;drop.setValue(-1);const a=Animated.spring(drop,{toValue:0,speed:14,bounciness:8,useNativeDriver:Platform.OS!=="web"});a.start();return()=>a.stop()},[falling.length,drop]);
 useEffect(()=>{if(!wave)return;waveAnim.setValue(-1);const a=Animated.timing(waveAnim,{toValue:1,duration:600,useNativeDriver:Platform.OS!=="web"});a.start();return()=>a.stop()},[wave,waveAnim]);
 return <View testID="board-v4" accessibilityLabel={"Plateau "+config.cols+" par "+config.rows} style={{width:width+12,height:height+12,padding:6,borderRadius:18,borderWidth:1,borderColor:colors?.board??theme.border,backgroundColor:theme.panel,shadowColor:"#19333c",shadowOpacity:.14,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:3}}>
  <View style={{width,height,overflow:"hidden",borderRadius:12,backgroundColor:theme.dark}}>
   {Array.from({length:config.rows*config.cols},(_,i)=>{const r=Math.floor(i/config.cols),c=i%config.cols,v=positions[r]?.[c]??"0",active=v!=="0";return <View key={i} style={{position:"absolute",left:c*cell+1,top:r*cell+1,width:cell-2,height:cell-2,borderRadius:7,backgroundColor:active?(theme.id==="standard"?"#e9dcb6":theme.accent+"55"):((r+c)%2?theme.alt:theme.tile),borderColor:active?theme.accent:theme.border,borderWidth:StyleSheet.hairlineWidth}}/>})}
   {tiles.map(t=>{const s=config.symbols.find(s=>s.id===t.symbol),k=cellKey(t.to.row,t.to.col);return <Tile key={t.id} tile={t} cell={cell} high={high.has(k)} remove={remove.has(k)} duration={duration} asset={t.symbol.startsWith("ball:")?theme.ball:symbolAsset(theme,s?.asset??"scatter",s?.oceanAsset)} labels={labels} sea={sea} theme={theme} gemColor={colors?.gem} effectColor={colors?.effect}/>})}
   {config.id==="crystal-rush"&&positions.flatMap((row,r)=>row.map((v,c)=>v==="0"?null:<View key={cellKey(r,c)} pointerEvents="none" style={{position:"absolute",left:c*cell+2,top:r*cell+2,maxWidth:cell-4,backgroundColor:"#252a2be8",borderRadius:4,paddingHorizontal:3,paddingVertical:1}}><Text numberOfLines={1} adjustsFontSizeToFit style={{color:"#fff3cf",fontSize:9,fontWeight:"800"}}>×{compact(v,10)}</Text></View>))}
   {falling.map((v,i)=><Animated.View key={"wave-m-"+i} pointerEvents="none" style={{position:"absolute",top:height*(.18+(i%3)*.22),left:width*(.12+(i%3)*.29),transform:[{translateY:Animated.multiply(drop,height)}],paddingHorizontal:6,paddingVertical:5,borderRadius:9,backgroundColor:theme.dark,borderColor:theme.accent,borderWidth:2,elevation:10}}><Text style={{fontWeight:"900",color:theme.light,fontSize:15}}>×{v}</Text></Animated.View>)}
   {wave&&<Animated.View pointerEvents="none" style={{position:"absolute",height:height,width:width*.46,backgroundColor:"#75e1e777",borderLeftWidth:5,borderRightWidth:2,borderColor:"#d0fff7",transform:[{translateX:Animated.multiply(waveAnim,width)}],opacity:.78}}/>}
  </View>
 </View>
}
