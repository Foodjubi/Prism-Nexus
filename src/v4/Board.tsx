import React,{useEffect,useRef} from "react";
import {Animated,View,Text,Image,Platform,Easing,StyleSheet} from "react-native";
import type {GravityMove,Grid} from "../engine/types.ts";
import type {GameConfig} from "./config.ts";
import {art} from "./art";
import {compact} from "../v3/ui";
export const cellKey=(r:number,c:number)=>r+","+c;
export const tilesFor=(g:Grid,fall=false,prefix=""):GravityMove[]=>g.flatMap((r,row)=>r.map((symbol,col)=>({id:prefix+"initial-"+row+"-"+col,symbol,from:{row:fall?row-g.length:row,col},to:{row,col},fresh:fall})));
function Tile({tile,cell,high,remove,duration,asset,labels,sea}:{tile:GravityMove;cell:number;high:boolean;remove:boolean;duration:number;asset:string;labels:boolean;sea:boolean}){
 const y=useRef(new Animated.Value(tile.from.row)).current,opacity=useRef(new Animated.Value(1)).current,scale=useRef(new Animated.Value(1)).current;
 const native=Platform.OS!=="web";
 useEffect(()=>{const a=Animated.timing(y,{toValue:tile.to.row,duration,easing:Easing.out(Easing.back(.6)),useNativeDriver:native});a.start();return()=>a.stop()},[tile.to.row,tile.from.row,duration,native,y]);
 useEffect(()=>{if(!remove){opacity.setValue(1);scale.setValue(1);return;}const a=Animated.parallel([Animated.timing(opacity,{toValue:0,duration:Math.min(duration,230),useNativeDriver:native}),Animated.timing(scale,{toValue:.25,duration:Math.min(duration,230),useNativeDriver:native})]);a.start();return()=>a.stop();},[remove,duration,native,opacity,scale]);
 return <Animated.View testID={"gem-"+tile.symbol} style={{position:"absolute",left:tile.to.col*cell,width:cell,height:cell,transform:[{translateY:Animated.multiply(y,cell)},{scale}],opacity,alignItems:"center",justifyContent:"center"}}>
  {high&&<View style={{position:"absolute",inset:2,backgroundColor:sea?"#38b9bc":"#fff7da",borderRadius:8,borderWidth:2,borderColor:sea?"#aafff8":"#b59650"}}/>}
  <Image source={art[asset]} resizeMode="contain" fadeDuration={0} style={{width:cell*1.07,height:cell*1.07}}/>
  {labels&&<Text style={{position:"absolute",bottom:0,backgroundColor:"#ffffffdd",fontSize:8,color:"#182225",fontWeight:"700"}}>{tile.symbol==="scatter"?"SC":tile.symbol.slice(0,2).toUpperCase()}</Text>}
 </Animated.View>
}
export function Board4({config,width,tiles,high,remove,duration,positions,labels,sea,wave,colors}:{config:GameConfig;width:number;tiles:GravityMove[];high:Set<string>;remove:Set<string>;duration:number;positions:string[][];labels:boolean;sea:boolean;wave:boolean;colors?:{board?:string;gem?:string;effect?:string}}){
 const cell=width/config.cols,height=cell*config.rows,waveAnim=useRef(new Animated.Value(-1)).current;
 useEffect(()=>{if(!wave)return;waveAnim.setValue(-1);const a=Animated.timing(waveAnim,{toValue:1,duration:600,useNativeDriver:Platform.OS!=="web"});a.start();return()=>a.stop()},[wave,waveAnim]);
 return <View testID="board-v4" accessibilityLabel={"Plateau "+config.cols+" par "+config.rows} style={{width:width+12,height:height+12,padding:6,borderRadius:18,borderWidth:1,borderColor:colors?.board??(sea?"#438b98":"#aab0b1"),backgroundColor:sea?"#173f4a":"#b7bebe",shadowColor:"#19333c",shadowOpacity:.14,shadowRadius:8,shadowOffset:{width:0,height:4},elevation:3}}>
  <View style={{width,height,overflow:"hidden",borderRadius:12,backgroundColor:sea?"#0b303d":"#e7e9e7"}}>
   {Array.from({length:config.rows*config.cols},(_,i)=>{const r=Math.floor(i/config.cols),c=i%config.cols,v=positions[r]?.[c]??"0",active=v!=="0";return <View key={i} style={{position:"absolute",left:c*cell+1,top:r*cell+1,width:cell-2,height:cell-2,borderRadius:7,backgroundColor:active?"#e9dcb6":sea?((r+c)%2?"#103c49":"#1c4c58"):((r+c)%2?"#edf0ef":"#fdfdfa"),borderColor:active?"#b59758":sea?"#255d6b":"#cdd3d2",borderWidth:StyleSheet.hairlineWidth}}/>})}
   {tiles.map(t=>{const s=config.symbols.find(s=>s.id===t.symbol),k=cellKey(t.to.row,t.to.col);return <Tile key={t.id} tile={t} cell={cell} high={high.has(k)} remove={remove.has(k)} duration={duration} asset={(sea?s?.oceanAsset:s?.asset)??s?.asset??"scatter"} labels={labels} sea={sea}/>})}
   {config.id==="crystal-rush"&&positions.flatMap((row,r)=>row.map((v,c)=>v==="0"?null:<View key={cellKey(r,c)} pointerEvents="none" style={{position:"absolute",left:c*cell+2,top:r*cell+2,maxWidth:cell-4,backgroundColor:"#252a2be8",borderRadius:4,paddingHorizontal:3,paddingVertical:1}}><Text numberOfLines={1} adjustsFontSizeToFit style={{color:"#fff3cf",fontSize:9,fontWeight:"800"}}>×{compact(v,10)}</Text></View>))}
   {wave&&<Animated.View pointerEvents="none" style={{position:"absolute",height:height,width:width*.46,backgroundColor:"#75e1e777",borderLeftWidth:5,borderRightWidth:2,borderColor:"#d0fff7",transform:[{translateX:Animated.multiply(waveAnim,width)}],opacity:.78}}/>}
  </View>
 </View>
}
