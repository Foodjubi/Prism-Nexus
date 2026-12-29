import React,{useMemo} from "react";
import {View,Text,Image,ScrollView} from "../v43/native";
import {Profile} from "../core/profile.ts";
import {prism} from "../machines/prism-v3/config.ts";
import {images} from "./art";
import {statistics} from "./stats";
import {Panel,Label,Txt,styles,P} from "./ui";
export function Collection({profile}:{profile:Profile}){
 const s=useMemo(()=>statistics(profile),[profile]);
 return <ScrollView testID="collection-screen" showsVerticalScrollIndicator={false} contentContainerStyle={{padding:16,paddingBottom:24,gap:15}}>
 <Text style={styles.h1}>Collection</Text><Txt style={{color:P.muted}}>Les neuf symboles de Prism Nexus. Les compteurs reflètent vos tours V3.</Txt>
 <View style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:10}}>{prism.symbols.map(sym=><Panel key={sym.id} style={{width:"48%",padding:12,alignItems:"center",gap:7}}>
 <Image source={images[sym.id]} resizeMode="contain" style={{width:"100%",height:112}} fadeDuration={0}/><Text style={{fontWeight:"600",fontSize:16,color:P.ink}}>{sym.name}</Text><Label>{sym.kind==="scatter"?"Bonus":"Cristal standard"}</Label><View style={{width:"100%",height:1,backgroundColor:P.border}}/><Txt style={{fontSize:12,color:P.muted}}>Apparitions · {s.appearances[sym.id]??0}</Txt><Txt style={{fontSize:12,color:P.muted}}>{sym.kind==="scatter"?"Bonus déclenchés · "+s.bonuses:"Groupes · "+(s.groupsBy[sym.id]??0)}</Txt><Txt style={{fontSize:11,color:P.muted}}>Poids · {sym.weight}/1012</Txt>
 </Panel>)}</View><Panel style={{gap:10}}><Label>Scatter</Label><Txt>3 = 10 tours gratuits · 4 = 15 · 5 = 20 · 6 = 25 · 7+ = 30. Les Scatters ne forment pas de groupes.</Txt></Panel></ScrollView>
}
