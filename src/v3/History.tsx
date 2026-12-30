import React,{useMemo,useState} from "react";
import {View,Text,ScrollView,Pressable} from "../v43/native";
import {Profile,TurnRecord} from "../core/profile.ts";
import {displayMoney as formatMoney} from "../core/money.ts";
import {prism} from "../machines/prism-v3/config.ts";
import {statistics,turnMax} from "./stats";
import {Panel,Label,Txt,Button,P,styles,compact} from "./ui";
function Value({label,value}:{label:string,value:string|number}){
 return <View style={{width:"48%",minHeight:66,borderBottomWidth:1,borderBottomColor:P.border,paddingVertical:8,gap:5}}><Label>{label}</Label><Text numberOfLines={1} adjustsFontSizeToFit style={{fontWeight:"600",fontSize:21,color:P.ink}}>{compact(String(value))}</Text></View>
}
function BalanceChart({p}:{p:Profile}){
 const tx=p.transactions.slice(-40),n=tx.map(t=>BigInt(t.balance)),min=n.reduce((a,b)=>a<b?a:b,n[0]??0n),max=n.reduce((a,b)=>a>b?a:b,min);
 return <Panel style={{gap:12}}><Label>Évolution du solde</Label><View style={{height:94,flexDirection:"row",alignItems:"flex-end",gap:2,borderBottomColor:P.border,borderBottomWidth:1}}>{n.map((b,i)=><View key={i} style={{flex:1,minHeight:3,height:8+(max===min?60:Number((b-min)*8500n/(max-min))/100),backgroundColor:i===n.length-1?P.ink:"#aeb4b6",borderTopLeftRadius:2,borderTopRightRadius:2}}/>)}</View><View style={{flexDirection:"row",justifyContent:"space-between"}}><Txt style={styles.small}>{tx.length} dernières transactions</Txt><Txt style={{fontSize:13,fontWeight:"600"}}>{compact(formatMoney(p.balance))}</Txt></View></Panel>
}
function Record({t}:{t:TurnRecord}){
 const [expanded,setExpanded]=useState(false);const net=BigInt(t.result.reward)-BigInt(t.debit),groups=t.result.frames.flatMap(f=>f.groups);
 return <Panel style={{padding:13,gap:8}}><Pressable accessibilityRole="button" onPress={()=>setExpanded(!expanded)} accessibilityLabel={"Détails du tour "+t.id} style={{gap:6}}>
 <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:8}}><View style={{flex:1}}><Txt style={{fontWeight:"600"}}>{t.free?"Tour gratuit":"Tour classique"} {t.machine!==prism.id?"· V2":""}</Txt><Txt style={styles.small}>{new Date(t.at).toLocaleString("fr-FR")}</Txt></View><Text adjustsFontSizeToFit numberOfLines={1} style={{fontWeight:"700",maxWidth:"47%",fontSize:17,color:net>0n?P.positive:net<0n?P.negative:P.muted}}>{net>0n?"+":""}{compact(formatMoney(net),18)}</Text></View>
 <View style={{flexDirection:"row",justifyContent:"space-between"}}><Txt style={styles.small}>Mise {formatMoney(t.debit)} · Gain {compact(formatMoney(t.result.reward),15)}</Txt><Txt style={{fontSize:13,fontWeight:"600"}}>{expanded?"−":"+"}</Txt></View>
 <View style={{flexDirection:"row",flexWrap:"wrap",gap:7}}>{[t.result.frames.length+" cascades",groups.length+" groupes","×"+compact(turnMax(t),10),(t.result.scatters??t.result.finalGrid.flat().filter(x=>x==="scatter").length)+" scatters","+"+t.result.freeAwarded+" gratuits"].map((x,i)=><Text key={i} style={{fontSize:11,color:P.muted,backgroundColor:"#eff0ef",paddingHorizontal:6,paddingVertical:3,borderRadius:5}}>{x}</Text>)}</View></Pressable>
 {expanded&&<View style={{borderTopWidth:1,borderTopColor:P.border,paddingTop:8,gap:5}}><Txt>Référence de mise : {formatMoney(t.stake)}</Txt><Txt>Solde après tour : {compact(formatMoney(t.balance))}</Txt>{groups.map((g,i)=><Txt key={i} style={{fontSize:12}}>{i+1}. {prism.symbols.find(s=>s.id===g.symbol)?.name??g.symbol} · {g.cells.length} · ×{compact(g.multiplierNumerator,14)} · {compact(formatMoney(g.reward))}</Txt>)}</View>}
 </Panel>
}
export function History({profile:p}:{profile:Profile}){
 const [legacy,setLegacy]=useState(false),[limit,setLimit]=useState(15),[view,setView]=useState<"stats"|"turns">("stats");const s=useMemo(()=>statistics(p,legacy),[p,legacy]);
 const turns=p.turns.filter(t=>legacy||t.machine===prism.id).slice().reverse();
 const items=[["Tours",s.turns],["Tours gratuits",s.free],["Tours positifs",s.positive],["Cascades",s.cascades],["Cascades / tour",s.averageCascades.toFixed(2)],["Plus grande cascade",s.maxCascade],["Groupes",s.groups],["Taille moy. groupe",s.averageGroup.toFixed(2)],["Plus grand groupe",s.largestGroup],["Multiplicateur maximal","×"+s.maxMultiplier],["Scatters",s.scatters],["Bonus déclenchés",s.bonuses],["Tours gratuits obtenus",s.freeAwarded],["Total misé",formatMoney(s.staked)],["Total reçu",formatMoney(s.paid)],["Résultat net",formatMoney(s.net)]];
 return <ScrollView testID="history-screen" contentContainerStyle={{padding:16,paddingBottom:24,gap:12}}><Text style={styles.h1}>Historique</Text><View style={{flexDirection:"row",gap:7}}><Button secondary={view!=="stats"} style={{flex:1}} onPress={()=>setView("stats")}>Statistiques</Button><Button secondary={view!=="turns"} style={{flex:1}} onPress={()=>setView("turns")}>Tous les tours</Button></View>
 {p.turns.some(t=>t.machine!==prism.id)&&<Button secondary onPress={()=>{setLegacy(!legacy);setLimit(15)}}>{legacy?"Incluant V2 · masquer":"Afficher aussi les anciens tours V2"}</Button>}
 {view==="stats"?<><BalanceChart p={p}/><Panel style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:5}}>{items.map(([label,value])=><Value key={label} label={String(label)} value={value}/>)}</Panel><Panel style={{gap:12}}><Label>Fréquence des symboles</Label>{prism.symbols.map(sym=>{const a=s.appearances[sym.id]??0,percent=s.totalAppearances?a/s.totalAppearances*100:0;return <View key={sym.id} style={{gap:4}}><View style={{flexDirection:"row",justifyContent:"space-between"}}><Txt style={{fontSize:12}}>{sym.name}</Txt><Txt style={{fontSize:12}}>{a} · {percent.toFixed(1)} %</Txt></View><View style={{height:6,backgroundColor:"#e9ebea",borderRadius:3}}><View style={{width:(percent+"%") as `${number}%`,height:6,backgroundColor:P.dark,borderRadius:3}}/></View></View>})}<Txt style={styles.small}>Apparitions initiales et nouveaux symboles, sans compter plusieurs fois les cristaux conservés. Historique V2 : comptage initial uniquement si disponible.</Txt></Panel></>:<>
 {!turns.length?<Panel><Txt>Aucun tour enregistré.</Txt></Panel>:turns.slice(0,limit).map(t=><Record key={t.id} t={t}/>)}{turns.length>limit&&<Button secondary onPress={()=>setLimit(limit+15)}>Afficher plus de tours</Button>}</>}
 <Txt style={styles.small}>Statistiques locales, sans recommandation de mise. Les résultats passés ne prédisent pas les suivants.</Txt></ScrollView>
}
