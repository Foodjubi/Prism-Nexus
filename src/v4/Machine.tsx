import React,{useEffect,useRef,useState} from "react";
import {View,Text,Image,ImageBackground,Pressable,ScrollView,TextInput,useWindowDimensions,Vibration,Modal} from "../v43/native";
import {Board4,tilesFor,cellKey} from "./Board";
import {launch,oceanBackground} from "./art";
import {useVisualTheme,themes} from "../v42/art";
import {Material,useTheme} from "../v43/theme";
import {Victory,type VictoryInfo} from "../v42/Victory";
import {P,Button,Label,Txt,Panel,styles,compact,Icon} from "../v3/ui";
import {formatMoney,parseMoney,toInput} from "../core/money";
import {usePlayer} from "../stores/player";
import {uniqueId,secureRandom} from "../services/random";
import {useForeground} from "../v3/foreground";
import {equippedCosmetic} from "../core/customization";
import type {Profile} from "../core/profile";
import type {EffectName} from "../v3/audio";
import type {GravityMove} from "../engine/types";
import {configFor,playV4,type Record4} from "./state";
import {blankPositions,type SpinResult} from "./engine";
import type {GameConfig,MachineId} from "./config";
const pause=(n:number)=>new Promise<void>(r=>setTimeout(r,n));
const money=(s:string|bigint)=>compact(formatMoney(s),23);
function Rules({config:c,onClose}:{config:GameConfig;onClose:()=>void}){
 return <Modal visible transparent animationType="fade" onRequestClose={onClose}><View style={{flex:1,backgroundColor:"#102029a0",padding:18,justifyContent:"center"}}><Panel style={{maxHeight:"90%",gap:10}}><Text style={styles.h2}>Règles · {c.name}</Text><ScrollView style={{flexGrow:0}} contentContainerStyle={{gap:10}}><Txt>{c.id==="crystal-rush"?"Groupes orthogonaux. La somme des multiplicateurs actifs des cases s'applique avant leur doublement. Les cases vierges ne s'ajoutent pas à la somme. Remise à zéro après un tour payé ; conservation pendant les gratuits.":"Au moins "+c.minimum+" symboles identiques n'importe où. Une vague peut déposer des multiplicateurs, additionnés aux gains de base en fin de tour. En bonus, seuls les tours gagnants enrichissent le cumul, sans effet rétroactif."}</Txt>
 <Txt style={{fontWeight:"600"}}>{c.cols} × {c.rows} · minimum {c.minimum} · version {c.version}</Txt><Txt>Bonus : {c.bonus.paid.map(([n,v])=>n+"+ → "+v).join(" · ")}. {c.bonus.free.length?"En gratuits : "+c.bonus.free.map(([n,v])=>n+"+ → "+v).join(", "):"Pas de redéclenchement pendant les gratuits."}</Txt>
 <Label>Probabilité par symbole généré</Label>{c.symbols.map(s=><View key={s.id} style={{flexDirection:"row",justifyContent:"space-between"}}><Txt>{s.name}</Txt><Txt>{(s.weight/10000).toLocaleString("fr-FR")}%</Txt></View>)}
 <Label>Gains de base · pour une mise de 100</Label>{c.symbols.filter(s=>s.id!=="scatter").map(s=><View key={s.id} style={{gap:3,borderBottomWidth:1,borderColor:P.border,paddingBottom:6}}><Txt style={{fontWeight:"600"}}>{s.name}</Txt><Txt style={styles.small}>{c.tiers.map(([n,f])=>n+"+ : "+(s.baseBps*f/200).toLocaleString("fr-FR")).join("  ·  ")}</Txt></View>)}
 {c.id==="abyssal-surge"&&<><Label>Vague · {c.wave.chance/10000} % par tour</Label><Txt>{c.wave.counts.map(x=>x.value+" dépôt(s) : "+x.weight/10000+" %").join(" · ")}</Txt>{c.wave.values.map(x=><View key={x.value} style={{flexDirection:"row",justifyContent:"space-between"}}><Txt>×{x.value}</Txt><Txt>{x.weight/10000} %</Txt></View>)}</>}
 <Txt style={styles.small}>Crédits uniquement fictifs. Gains et pertes nettes affichés séparément. Les observations passées ne prédisent pas un tour.</Txt></ScrollView><Button onPress={onClose}>Fermer</Button></Panel></View></Modal>
}
export function Machine4({profile:p,id,play,back,remote}:{profile:Profile;id:MachineId;play:(e:EffectName)=>void;back:()=>void;remote?:{run:(bet:bigint)=>Promise<{record:Record4;result:SpinResult}>;owner:boolean}}){
 const {palette}=useTheme();
 const c=configFor(p,id),bonus=p.v4!.bonuses[id],last=p.v4!.records[id].at(-1),theme=useVisualTheme(p,id),sea=theme.id==="ocean";
 const size=useWindowDimensions(),foreground=useForeground(),{update,busy}=usePlayer();
 const demo=()=>Array.from({length:c.rows},(_,r)=>Array.from({length:c.cols},(_,col)=>c.symbols[(r*3+col*5)%(c.symbols.length-1)].id));
 const compatible=last&&last.finalGrid.length===c.rows&&last.finalGrid[0]?.length===c.cols;
 const [tiles,setTiles]=useState<GravityMove[]>(()=>tilesFor(compatible?last.finalGrid:demo())),[positions,setPositions]=useState(()=>bonus?.positions??blankPositions(c));
 const [stake,setStake]=useState(toInput(BigInt(c.bet.presets[0]))),[draft,setDraft]=useState(stake),[custom,setCustom]=useState(false),[rules,setRules]=useState(false);
 const [victory,setVictory]=useState<VictoryInfo|null>(null),[falling,setFalling]=useState<number[]>([]);
 const [playing,setPlaying]=useState(false),[error,setError]=useState(""),[high,setHigh]=useState(new Set<string>()),[remove,setRemove]=useState(new Set<string>()),[duration,setDuration]=useState(0),[wave,setWave]=useState(false);
 const [total,setTotal]=useState(last?.reward??"0"),[cascade,setCascade]=useState(last?.cascadeCount??0),[seen,setSeen]=useState(last?.scatters??0),[mult,setMult]=useState(bonus?.carry??last?.multiplier??"1"),[note,setNote]=useState("Prêt"),[record,setRecord]=useState<Record4|undefined>(last),[waveValues,setWaveValues]=useState<number[]>(last?.wave??[]);
 const working=useRef(false),mounted=useRef(true),active=useRef(foreground),token=useRef(0),settled=useRef<{record:Record4;result:SpinResult}|null>(null);
 const speed=p.settings.animation==="reduced"?0:p.settings.animation==="fast"?.45:1;
 const ms=c.animationMs*speed;
 let bet=0n;try{bet=bonus?BigInt(bonus.stake):parseMoney(stake)}catch{}
 const invalid=!bonus&&(bet<BigInt(c.bet.min)||bet>BigInt(c.bet.max)||(!remote?.owner&&bet>BigInt(p.balance)));
 const short=size.height<780,spinSize=short?80:93;
 const width=Math.floor(Math.min(size.width-42,440,Math.max(215,size.height-(bonus?505:460))));
 const color=theme.dark;
 const finish=(r:Record4,result:SpinResult,show=false)=>{if(!mounted.current)return;setHigh(new Set());setRemove(new Set());setDuration(0);setWave(false);setFalling([]);setTiles(tilesFor(result.finalGrid));setPositions(result.positions);setTotal(r.reward);setCascade(r.cascadeCount);setSeen(r.scatters);setMult(id==="abyssal-surge"?(r.free?r.carry:r.multiplier):r.maxMultiplier);setWaveValues(r.wave);setRecord(r);setNote(r.award?"+"+r.award+" spins gratuits":r.free&&BigInt(r.credited)>0n?"Session créditée":"Tour terminé");setPlaying(false);working.current=false;settled.current=null;if(show&&BigInt(r.reward)>BigInt(r.debit))setVictory({title:c.name,stake:r.debit,reward:r.reward,credited:r.credited,multiplier:"×"+(id==="crystal-rush"?r.maxMultiplier:r.multiplier),deferred:r.free&&r.credited==="0",details:[{label:"Cascades",value:String(r.cascadeCount)},{label:"Groupes",value:String(r.groups.length)},{label:"Scatters",value:String(r.scatters)},{label:"Tours gratuits obtenus",value:String(r.award)},...(r.wave.length?[{label:"Multiplicateurs tombés",value:r.wave.map(x=>"×"+x).join(" + ")}]:[]),...r.groups.map(g=>({label:g.symbol+" · "+g.size+" symboles",value:money(g.reward)+" crédits · ×"+g.multiplier}))]});};
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;token.current++;working.current=false}},[]);
 useEffect(()=>{active.current=foreground;if(!foreground&&settled.current){token.current++;finish(settled.current.record,settled.current.result)}},[foreground]);
 const run=async()=>{
  if(working.current||busy||invalid||!active.current)return;working.current=true;setPlaying(true);setVictory(null);setFalling([]);setError("");setNote(bonus?"Spin gratuit":"Lancement");setTotal("0");setCascade(0);setSeen(0);setWaveValues([]);setPositions(bonus?.positions??blankPositions(c));setMult(bonus?.carry??"1");
  const nonce=++token.current,prefix=nonce+"-";const wait=async(n:number)=>{await pause(n*speed);if(!mounted.current||!active.current||token.current!==nonce)throw Error("animation-cancelled")};
  try{
   const t=remote?await remote.run(bet):await update(profile=>{const out=playV4(profile,id,bet,secureRandom(),uniqueId());return {profile:out.profile,value:{record:out.record,result:out.result}}});
   settled.current=t;if(!mounted.current)return;if(!active.current||token.current!==nonce){finish(t.record,t.result);return}
   const r=t.result;let sum=0n;
   setDuration(ms);setTiles(tilesFor(r.initialGrid,true,prefix));setSeen(r.initialGrid.flat().filter(x=>x==="scatter").length);play(theme.id==="standard"?"drop":theme.fx);await wait(c.animationMs);
   if(r.wave.length){setWaveValues(r.wave);setWave(true);play("wave");setNote("Vague · "+r.wave.map(x=>"×"+x).join(" + "));let acc=BigInt(bonus?.carry??"0");for(const [i,value] of r.wave.entries()){setFalling(r.wave.slice(0,i+1));acc+=BigInt(value);setMult(String(acc));await wait(270)}setWave(false);setFalling([]);}
   for(const [i,f] of r.frames.entries()){
    setCascade(i+1);setPositions(f.positions);
    for(const g of f.groups){
     setHigh(new Set(g.cells.map(x=>cellKey(x.row,x.col))));setNote((c.symbols.find(s=>s.id===g.symbol)?.name??g.symbol)+" · "+g.cells.length+" · "+(id==="crystal-rush"?"×"+g.multiplier+" · ":"")+money(g.reward)+" crédits");
     sum+=BigInt(g.reward);setTotal(String(sum));if(id==="crystal-rush")setMult(g.multiplier);play("collision");await wait(260);
    }
    const removed=new Set(f.groups.flatMap(g=>g.cells.map(x=>cellKey(x.row,x.col))));setHigh(removed);setRemove(removed);setDuration(ms);play(theme.id==="standard"?"shatter":theme.fx);if(p.settings.vibrations)Vibration.vibrate(15);await wait(Math.min(c.animationMs/2,240));
    setPositions(f.afterPositions);setRemove(new Set());setHigh(new Set());setTiles(f.moves.map(m=>({...m,id:prefix+m.id})));setSeen(n=>Math.max(n,f.after.flat().filter(x=>x==="scatter").length));play(theme.id==="standard"?"drop":theme.fx);await wait(c.animationMs);
   }
   if(id==="abyssal-surge"){setMult(r.multiplier);setTotal(r.reward);setNote("Base "+money(r.base)+" × "+r.multiplier+" = "+money(r.reward));await wait(360);}
   if(r.freeAwarded){play("bonus");setNote("+"+r.freeAwarded+" spins gratuits");await wait(650);}
   finish(t.record,t.result,true);
  }catch(e){if(!mounted.current)return;if(settled.current){finish(settled.current.record,settled.current.result);}else{setError(String(e));setPlaying(false);working.current=false;}}
 };
 const adjust=(dir:number)=>{if(playing||bonus)return;const ps=c.bet.presets.map(BigInt);const next=dir>0?ps.find(x=>x>bet)??ps.at(-1)!:ps.slice().reverse().find(x=>x<bet)??ps[0];setStake(toInput(next));};
 const editStake=()=>{setDraft(toInput(bet));setCustom(true)};
 const received=record?BigInt(record.reward)-BigInt(record.debit):0n;
 const cosmetic={board:equippedCosmetic(p,"board")?.color,gem:equippedCosmetic(p,"gem")?.color,effect:equippedCosmetic(p,"effect")?.color};
 return <ImageBackground source={theme.background} resizeMode="cover" style={{flex:1}}>{sea&&<View pointerEvents="none" style={{position:"absolute",inset:0,backgroundColor:"#08272e",opacity:.65}}/>}{equippedCosmetic(p,"background")?.color&&<View pointerEvents="none" style={{position:"absolute",inset:0,backgroundColor:equippedCosmetic(p,"background")!.color,opacity:.22}}/>}<ScrollView testID={"machine-"+id} showsVerticalScrollIndicator={false} contentContainerStyle={{alignItems:"center",paddingHorizontal:10,paddingTop:short?5:10,paddingBottom:16,gap:short?5:9}}>
  <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",width:"100%",paddingHorizontal:6,backgroundColor:theme.background?"#ffffffed":undefined,borderRadius:12}}><Pressable accessibilityRole="button" accessibilityLabel="Retour à l’accueil" onPress={back} style={{padding:8,minHeight:44,justifyContent:"center"}}><Txt style={{fontSize:24}}>‹</Txt></Pressable><View style={{alignItems:"center",flex:1}}><Label>{sea?"ÉDITION OCÉAN":theme.id!=="standard"?theme.title.toUpperCase():id==="crystal-rush"?"Cristaux & cascades":"Marées & cascades"}</Label><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:25,fontWeight:"700",letterSpacing:-.8,color:P.ink}}>{c.name}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Règles et probabilités" onPress={()=>setRules(true)} style={{padding:10}}><Icon name="info"/></Pressable></View>
  <View style={{width:width+12,backgroundColor:color,borderRadius:13,padding:short?7:10,flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:4}}>
   {[["GAIN DU TOUR",money(total)],["CASCADES",String(cascade)],["MULTIPLICATEUR","×"+compact(mult==="0"?"1":mult,10)]].map(([label,v])=><View key={label} style={{flex:1,alignItems:"center"}}><Text style={{fontSize:9,color:"#c4d2d3",fontWeight:"700",letterSpacing:.5,textAlign:"center"}}>{label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{color:"#fff",fontSize:20,fontWeight:"700",maxWidth:"100%"}}>{v}</Text></View>)}
  </View>
  <Board4 config={c} width={width} tiles={tiles} high={high} remove={remove} duration={duration} positions={positions} labels={p.settings.colorblind} sea={sea} wave={wave} colors={cosmetic} theme={theme} falling={falling}/>
  <View style={{width:width+12,backgroundColor:theme.background?"#ffffffe9":undefined,borderRadius:8,flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:4}}><View><Label>Scatters</Label><Txt style={{fontSize:15,fontWeight:"700"}}>{seen}</Txt></View>{id==="abyssal-surge"&&<View style={{alignItems:"center",flex:1}}><Label>Vague</Label><Txt lines={1} style={{fontSize:13,fontWeight:"700"}}>{waveValues.length?waveValues.map(x=>"×"+x).join(" + "):"Aucune"}</Txt></View>}<View style={{alignItems:"flex-end"}}><Label>Spins gratuits</Label><Txt style={{fontSize:15,fontWeight:"700"}}>{bonus?.remaining??0}</Txt></View></View>
  {bonus&&<View style={{width:width+12,backgroundColor:"#e9e3cf",padding:7,borderRadius:9,flexDirection:"row",justifyContent:"space-between",gap:6}}><Txt style={{fontSize:12}}>Bonus en cours · mise {money(bonus.stake)}</Txt><Txt style={{fontSize:12,fontWeight:"700"}}>Cumul {money(bonus.pending)}</Txt></View>}
  <View style={{minHeight:short?24:32,width:width+12,backgroundColor:theme.background?"#ffffffe9":undefined,borderRadius:8,alignItems:"center",justifyContent:"center"}}><Txt style={{fontSize:12,textAlign:"center",color:P.muted}}>{note}</Txt>{!playing&&record&&<Txt style={{fontSize:12,color:received>0n?P.positive:received<0n?P.negative:P.muted}}>{record.free?"Gain du spin gratuit":"Résultat net"} : {received>0n?"+":""}{money(received)}{record.free?" · crédit fin de session":""}</Txt>}</View>
  <View style={{flexDirection:"row",alignItems:"center",justifyContent:"center",width:width+12,gap:15}}>
   <View style={{flex:1,alignItems:"center"}}><Button secondary disabled={playing||!!bonus||bet<=BigInt(c.bet.min)} onPress={()=>adjust(-1)} style={{width:48,height:48,borderRadius:24}}>−</Button><Label>Mise</Label></View>
   <Pressable testID="spin-v4" accessibilityRole="button" accessibilityLabel={bonus?"Spin gratuit":"Spin"} disabled={playing||busy||invalid} onPress={()=>void run()} style={({pressed})=>({width:spinSize,height:spinSize,alignItems:"center",justifyContent:"center",opacity:playing||busy||invalid?.45:1,transform:[{scale:pressed?.94:1}],borderRadius:48,borderColor:equippedCosmetic(p,"button")?.color??theme.accent,borderWidth:2,backgroundColor:theme.id==="standard"?"#e6e9e7":theme.panel})}>{theme.id==="standard"?<Image source={launch} resizeMode="contain" style={{width:spinSize-5,height:spinSize-5}}/>:<View style={{width:spinSize-10,height:spinSize-10,borderRadius:spinSize/2,overflow:"hidden",borderWidth:2,borderColor:theme.accent,justifyContent:"center",alignItems:"center"}}><Material opacity={.88}/><View style={{width:0,height:0,borderTopWidth:14,borderBottomWidth:14,borderLeftWidth:22,borderTopColor:"transparent",borderBottomColor:"transparent",borderLeftColor:palette.ink}}/></View>}<View style={{position:"absolute",bottom:5,borderRadius:5,backgroundColor:color,paddingHorizontal:7,paddingVertical:2}}><Text style={{color:"white",fontSize:10,fontWeight:"800"}}>{playing?"EN COURS":bonus?"GRATUIT":"SPIN"}</Text></View></Pressable>
   <View style={{flex:1,alignItems:"center"}}><Button secondary disabled={playing||!!bonus||bet>=BigInt(c.bet.max)} onPress={()=>adjust(1)} style={{width:48,height:48,borderRadius:24}}>+</Button><Label>Mise</Label></View>
  </View>
  <View style={{flexDirection:"row",gap:7,width:width+12}}><Button secondary disabled={playing||!!bonus} onPress={editStake} style={{flex:1}}>{money(bet)} crédits · modifier</Button><Button secondary disabled={playing||!!bonus} onPress={()=>{setDraft(toInput(!remote?.owner&&BigInt(p.balance)<BigInt(c.bet.max)?BigInt(p.balance):BigInt(c.bet.max)));setCustom(true)}}>Max</Button></View>
  {invalid&&!playing&&<Txt style={{fontSize:12,color:P.negative}}>Mise indisponible. {BigInt(p.balance)<BigInt(c.bet.min)?"Consultez la roue quotidienne.":""}</Txt>}{!!error&&<Txt style={{fontSize:12,color:P.negative}}>{error}</Txt>}
  {custom&&<Modal visible transparent animationType="fade" onRequestClose={()=>setCustom(false)}><View style={{flex:1,backgroundColor:"#0007",justifyContent:"center",padding:20}}><Panel style={{gap:12}}><Text style={styles.h2}>Mise fictive</Text><TextInput value={draft} onChangeText={setDraft} accessibilityLabel="Montant" keyboardType="decimal-pad" style={{borderRadius:10,borderWidth:1,borderColor:P.border,padding:12,fontSize:18,color:P.ink}}/><View style={{flexDirection:"row",flexWrap:"wrap",gap:5}}>{c.bet.presets.map(v=><Button secondary key={v} onPress={()=>setDraft(toInput(BigInt(v)))}>{money(v)}</Button>)}</View><Txt style={styles.small}>{money(c.bet.min)} à {money(c.bet.max)} crédits. Aucun argent réel.</Txt><Button onPress={()=>{try{const val=parseMoney(draft);if(val<BigInt(c.bet.min)||val>BigInt(c.bet.max)||(!remote?.owner&&val>BigInt(p.balance)))throw Error("Mise non autorisée");setStake(draft);setCustom(false);setError("")}catch(e){setError(String(e));setCustom(false)}}}>Confirmer la mise</Button><Button secondary onPress={()=>setCustom(false)}>Annuler</Button></Panel></View></Modal>}
  {rules&&<Rules config={c} onClose={()=>setRules(false)}/>}
 </ScrollView>{victory&&<Victory info={victory} theme={theme.content?.includes("victory")===false?themes.standard:theme} onClose={()=>setVictory(null)}/>}</ImageBackground>
}
