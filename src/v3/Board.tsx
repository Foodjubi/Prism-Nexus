import React,{useEffect,useRef} from "react";
import {View,Text,Animated,Image,Platform,Easing,StyleSheet} from "../v43/native";
import type {GravityMove,Grid} from "../engine/types.ts";
import {images} from "./art";
import {P} from "./ui";
export const initialTiles=(grid:Grid,fall=false):GravityMove[]=>grid.flatMap((r,row)=>r.map((symbol,col)=>({id:"initial-"+row+"-"+col,symbol,from:{row:fall?row-grid.length:row,col},to:{row,col},fresh:fall})));
export const cellKey=(r:number,c:number)=>r+","+c;
function Tile({tile,cell,highlight,remove,ms,labels,low}:{tile:GravityMove,cell:number,highlight:boolean,remove:boolean,ms:number,labels:boolean,low:boolean}){
 const y=useRef(new Animated.Value(tile.from.row)).current;
 const alpha=useRef(new Animated.Value(1)).current;
 const scale=useRef(new Animated.Value(1)).current;
 const native=Platform.OS!=="web";
 useEffect(()=>{
  const a=Animated.timing(y,{toValue:tile.to.row,duration:ms,easing:Easing.out(Easing.back(.6)),useNativeDriver:native});a.start();return()=>a.stop();
 },[tile.to.row,tile.from.row,ms,y,native]);
 useEffect(()=>{
  if(!remove){alpha.setValue(1);scale.setValue(1);return;}
  const a=Animated.parallel([Animated.timing(alpha,{toValue:0,duration:ms*.52,useNativeDriver:native}),Animated.timing(scale,{toValue:.55,duration:ms*.52,useNativeDriver:native})]);a.start();return()=>a.stop();
 },[remove,ms,native,alpha,scale]);
 return <Animated.View testID={"gem-"+tile.symbol} style={{position:"absolute",left:tile.to.col*cell,width:cell,height:cell,transform:[{translateY:Animated.multiply(y,cell)},{scale}],opacity:alpha,justifyContent:"center",alignItems:"center"}}>
  {highlight&&<View style={{position:"absolute",top:2,left:2,right:2,bottom:2,backgroundColor:"#fff",borderRadius:8,borderWidth:2,borderColor:"#4c5155"}}/>}
  <Image source={images[tile.symbol]} resizeMode="contain" fadeDuration={0} style={{width:cell*1.17,height:cell*1.17,opacity:highlight?1:.99}}/>
  {labels&&<Text style={{position:"absolute",bottom:1,fontSize:8,color:P.ink,backgroundColor:"#ffffffe0",fontWeight:"700"}}>{tile.symbol==="scatter"?"SC":tile.symbol.slice(0,2).toUpperCase()}</Text>}
 </Animated.View>
}
export function Board({width,tiles,high,remove,ms,labels,low}:{width:number,tiles:GravityMove[],high:Set<string>,remove:Set<string>,ms:number,labels:boolean,low:boolean}){
 const cell=width/7;
 return <View accessibilityLabel="Plateau 7 par 7" style={[s.board,{width:width+12,height:width+12},!low&&{shadowColor:"#2e3337",shadowOpacity:.14,shadowRadius:10,shadowOffset:{width:0,height:5},elevation:3}]}>
  <View style={{width,height:width,overflow:"hidden",borderRadius:10,backgroundColor:"#ededeb"}}>
   {Array.from({length:49},(_,i)=><View key={i} style={{position:"absolute",width:cell-2,height:cell-2,left:(i%7)*cell+1,top:Math.floor(i/7)*cell+1,borderRadius:6,backgroundColor:(i+Math.floor(i/7))%2?"#f3f3f1":"#fafaf9",borderWidth:StyleSheet.hairlineWidth,borderColor:"#d6d7d6"}}/>)}
   {tiles.map(tile=>{const k=cellKey(tile.to.row,tile.to.col);return <Tile key={tile.id} tile={tile} cell={cell} highlight={high.has(k)} remove={remove.has(k)} ms={ms} labels={labels} low={low}/>})}
  </View>
 </View>
}
const s=StyleSheet.create({board:{padding:6,borderColor:"#bfc3c3",borderWidth:1,backgroundColor:"#dce0df",borderRadius:16,alignItems:"center",justifyContent:"center"}});
