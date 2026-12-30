import React from "react";
import {Modal,View,Text,ScrollView,ImageBackground,Image} from "../v43/native";
import {Button,Label,Txt,Panel,styles} from "../v3/ui";
import {displayMoney as formatMoney} from "../core/money";
import type {VisualTheme} from "./art";
export type VictoryInfo={title:string;stake:string;reward:string;credited?:string;multiplier:string;details:{label:string;value:string}[];deferred?:boolean}
export function VictoryBody({info,theme,onClose,preview=false}:{info:VictoryInfo;theme:VisualTheme;onClose:()=>void;preview?:boolean}){
 const gain=BigInt(info.reward)-BigInt(info.stake);
 return <ImageBackground source={theme.background} resizeMode="cover" style={{borderRadius:24,overflow:"hidden",backgroundColor:theme.panel}}><View style={{backgroundColor:theme.background?"#10212c55":undefined,padding:12,gap:12}}>
 <View style={{height:125,alignItems:"center",justifyContent:"center",backgroundColor:theme.dark,borderRadius:18,overflow:"hidden"}}>
 {Array.from({length:18},(_,i)=><View key={i} style={{position:"absolute",left:((i*37+7)%96)+"%" as `${number}%`,top:((i*19+5)%92)+"%" as `${number}%`,height:i%3===0?5:3,width:i%3===0?5:3,borderRadius:4,backgroundColor:theme.particle,opacity:.6}}/>)}
 <Text style={{fontSize:12,letterSpacing:3,fontWeight:"700",color:theme.light}}>{preview?"APERÇU · AUCUN GAIN":"RÉSULTAT POSITIF"}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:35,color:"#fff",fontWeight:"800",maxWidth:"95%"}}>+{formatMoney(gain)}</Text><Text style={{color:theme.light,fontWeight:"600"}}>crédits nets fictifs</Text></View>
 <Panel style={{gap:10}}><Label>{info.title}</Label>{[["Mise débitée",formatMoney(info.stake)],["Gain brut",formatMoney(info.reward)],["Gain net","+"+formatMoney(gain)],["Multiplicateur",info.multiplier],...(info.credited!==undefined?[["Crédité",formatMoney(info.credited)]]:[]),...info.details.map(d=>[d.label,d.value])].map(([label,value],i)=><View key={i} style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12}}><Txt style={{fontSize:13,flex:1}}>{label}</Txt><Text numberOfLines={2} style={{fontWeight:"700",textAlign:"right",color:"#20313b",maxWidth:"62%"}}>{value}</Text></View>)}{info.deferred&&<Txt style={styles.small}>Les gains des spins gratuits sont crédités en fin de session.</Txt>}</Panel>
 <Button onPress={onClose} secondary>{preview?"Fermer l’aperçu":"Fermer"}</Button></View></ImageBackground>
}
export function Victory({info,theme,onClose,preview=false}:{info:VictoryInfo;theme:VisualTheme;onClose:()=>void;preview?:boolean}){
 return <Modal visible animationType="fade" transparent onRequestClose={onClose}><View testID="victory-modal" style={{flex:1,backgroundColor:"#101c27c0",padding:16,justifyContent:"center"}}><ScrollView style={{maxHeight:"91%",flexGrow:0}} contentContainerStyle={{maxWidth:460,alignSelf:"center",width:"100%"}}><VictoryBody info={info} theme={theme} onClose={onClose} preview={preview}/></ScrollView></View></Modal>;
}
