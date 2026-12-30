import React from "react";
import {Text,View,Pressable,StyleSheet, type ViewStyle,type TextStyle} from "../v43/native";
import {Material,useTheme} from "../v43/theme";
export const P={ink:"#1d2226",muted:"#56656b",faint:"#9ba0a3",border:"#d5d7d6",paper:"#f7f7f5",white:"#ffffff",silver:"#bac0c2",dark:"#31373d",positive:"#27664d",negative:"#823f3e"};
export const styles=StyleSheet.create({
 row:{flexDirection:"row",alignItems:"center",gap:10},
 panel:{backgroundColor:"rgba(255,255,255,.92)",borderWidth:1,borderColor:P.border,borderRadius:18,padding:15},
 label:{fontSize:10,fontWeight:"700",letterSpacing:1.55,color:P.muted,textTransform:"uppercase"},
 h1:{fontSize:28,fontWeight:"600",letterSpacing:-.7,color:P.ink},
 h2:{fontSize:18,fontWeight:"600",color:P.ink,letterSpacing:-.3},
 body:{fontSize:14,color:P.ink,lineHeight:20},
 small:{fontSize:11,color:P.muted,lineHeight:15},
 value:{fontSize:22,fontWeight:"600",color:P.ink,fontVariant:["tabular-nums"] as const},
});
export function Label({children,style}:{children:React.ReactNode,style?:TextStyle}){return <Text style={[styles.label,style]}>{children}</Text>}
export function Txt({children,style,lines}:{children:React.ReactNode,style?:TextStyle,lines?:number}){return <Text numberOfLines={lines} style={[styles.body,style]}>{children}</Text>}
export function Panel({children,style}:{children:React.ReactNode,style?:ViewStyle}){const {palette,id,policy}=useTheme();return <View style={[styles.panel,id!=="standard"&&{backgroundColor:palette.surface,borderColor:palette.border,shadowColor:palette.deep,shadowOpacity:policy.shadow?.35:0,shadowRadius:8,shadowOffset:{width:0,height:3},elevation:policy.shadow?2:0},style]}><Material opacity={id==="standard"?.10:.20} radius={18}/>{children}</View>}
export function Button({children,onPress,disabled=false,secondary=false,label,style}:{children:React.ReactNode,onPress:()=>void,disabled?:boolean,secondary?:boolean,label?:string,style?:ViewStyle}){
 const {palette,id,onDeep,policy}=useTheme();
 return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({pressed})=>[{minHeight:46,justifyContent:"center",alignItems:"center",paddingHorizontal:13,borderRadius:12,overflow:"hidden",backgroundColor:secondary?palette.raised:palette.deep,borderWidth:1,borderColor:secondary?palette.border:palette.accent,opacity:disabled?.42:pressed?.72:1,transform:[{scale:pressed?.975:1}],shadowColor:palette.deep,shadowOpacity:policy.shadow?.28:0,shadowRadius:3,shadowOffset:{width:0,height:2},elevation:policy.shadow?2:0},style]}><Material opacity={id==="standard"?.15:secondary?.25:.18}/><View pointerEvents="none" style={{position:"absolute",left:5,right:5,top:2,height:1,backgroundColor:palette.highlight,opacity:.46}}/><Text style={{fontWeight:"700",color:secondary?palette.ink:onDeep,fontSize:13,textAlign:"center"}}>{children}</Text></Pressable>
}
export function Icon({name,color,size=24}:{name:"machine"|"history"|"collection"|"settings"|"sound"|"mute"|"info"|"next"|"shop",color?:string,size?:number}){
 const {palette}=useTheme();color=color===P.ink||color===undefined?palette.ink:color===P.muted?palette.muted:color;
 const line={position:"absolute" as const,backgroundColor:color,borderRadius:2};
 const rect={position:"absolute" as const,borderColor:color,borderWidth:1.8,borderRadius:3};
 return <View style={{width:size,height:size,position:"relative"}} accessibilityElementsHidden importantForAccessibility="no">
 {name==="machine"?<>{Array.from({length:9},(_,i)=><View key={i} style={[rect,{width:size/3-2,height:size/3-2,left:(i%3)*size/3+1,top:Math.floor(i/3)*size/3+1,borderWidth:1.5,borderRadius:1.5}]}/>)}</>:
 name==="history"?<><View style={[rect,{top:2,left:2,right:2,bottom:2,borderRadius:size/2}]}/><View style={[line,{width:2,height:size*.30,left:size*.48,top:size*.22}]}/><View style={[line,{width:size*.25,height:2,left:size*.48,top:size*.48,transform:[{rotate:"30deg"}]}]}/></>:
 name==="collection"?<><View style={[rect,{width:size*.62,height:size*.62,left:size*.19,top:size*.19,transform:[{rotate:"45deg"}]}]}/><View style={[line,{width:1.5,height:size*.68,left:size*.49,top:size*.16}]}/><View style={[line,{height:1.5,width:size*.68,left:size*.16,top:size*.49}]}/></>:
 name==="shop"?<><View style={[rect,{top:size*.31,left:size*.12,right:size*.12,bottom:size*.10,borderRadius:3}]}/><View style={[rect,{width:size*.38,height:size*.38,left:size*.31,top:size*.09,borderBottomWidth:0,borderTopLeftRadius:8,borderTopRightRadius:8}]}/></>:
 name==="settings"?<>{[.23,.5,.77].map((y,i)=><React.Fragment key={y}><View style={[line,{height:1.8,width:size*.83,left:size*.085,top:size*y}]}/><View style={[rect,{width:5,height:7,left:size*(i===1?.59:.31),top:size*y-2.5,backgroundColor:palette.surface,borderRadius:2}]}/></React.Fragment>)}</>:
 name==="info"?<><View style={[rect,{top:2,left:2,right:2,bottom:2,borderRadius:size/2}]}/><View style={[line,{width:2,height:8,top:10,left:size/2-1}]}/><View style={[line,{height:3,width:3,left:size/2-1.5,top:5}]}/></>:
 name==="next"?<><View style={[line,{width:2,height:size*.63,left:size*.75,top:size*.18}]}/><View style={{position:"absolute",left:size*.16,top:size*.19,width:0,height:0,borderTopWidth:size*.31,borderBottomWidth:size*.31,borderLeftWidth:size*.45,borderTopColor:"transparent",borderBottomColor:"transparent",borderLeftColor:color}}/></>:
 <><View style={[rect,{width:size*.25,height:size*.42,left:size*.07,top:size*.3}]}/><View style={[rect,{width:size*.42,height:size*.65,left:size*.21,top:size*.185,transform:[{rotate:"45deg"}],borderLeftWidth:0,borderBottomWidth:0}]}/>{name==="mute"?<View style={[line,{width:size*.95,height:2,left:0,top:size*.46,transform:[{rotate:"-45deg"}]}]}/>:<View style={[rect,{width:size*.27,height:size*.65,left:size*.67,top:size*.18,borderLeftWidth:0,borderTopWidth:0,borderBottomWidth:0,borderRadius:10}]}/>}</>}
 </View>
}
export function compact(raw:string,max=22){return raw.length<=max?raw:raw.slice(0,8)+"…"+raw.slice(-5)+" ("+raw.replace(/[^0-9]/g,"").length+" ch.)"}
