import React,{useEffect,useMemo,useRef,useState} from "react";
import {View,Text,Image,Pressable,ScrollView,TextInput,useWindowDimensions,Vibration,Modal} from "../v43/native";
import {Board,initialTiles,cellKey} from "./Board";
import {launch} from "./art";
import {Button,Label,Txt,Panel,P,styles,compact,Icon} from "./ui";
import {prism,difficulty} from "../machines/prism-v3/config.ts";
import {displayMoney as formatMoney,parseMoney,toInput} from "../core/money.ts";
import {playTurn,grantPracticeCredits,type Profile,type TurnRecord} from "../core/profile.ts";
import {usePlayer} from "../stores/player";
import {uniqueId,secureRandom} from "../services/random";
import type {GravityMove} from "../engine/types.ts";
import {useForeground} from "./foreground";
import type {EffectName} from "./audio";
const demoGrid=Array.from({length:7},(_,r)=>Array.from({length:7},(_,c)=>prism.symbols[(r*3+c*5)%8].id));
const money=(s:string|bigint)=>formatMoney(s);
const pause=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export function Machine({profile,selected,play}:{profile:Profile,selected:boolean,play:(effect:EffectName)=>void}){
 const {width,height}=useWindowDimensions(),foreground=useForeground(),{update,busy}=usePlayer();
 const last=profile.turns.filter(t=>t.machine===prism.id).at(-1);
 const [tiles,setTiles]=useState<GravityMove[]>(()=>initialTiles(last?.result.finalGrid??demoGrid));
 const [stake,setStake]=useState("10"),[playing,setPlaying]=useState(false),[error,setError]=useState(""),[info,setInfo]=useState(false),[custom,setCustom]=useState(false),[draft,setDraft]=useState("10");
 const [high,setHigh]=useState<Set<string>>(new Set()),[remove,setRemove]=useState<Set<string>>(new Set()),[motion,setMotion]=useState(0);
 const [mult,setMult]=useState(last?.result.nextMultiplier??"1"),[total,setTotal]=useState(last?.result.reward??"0"),[cascade,setCascade]=useState(last?.result.frames.length??0),[groups,setGroups]=useState(last?.result.frames.reduce((a,f)=>a+f.groups.length,0)??0);
 const [scatters,setScatters]=useState(last?.result.scatters??0),[note,setNote]=useState(last?"Dernier tour":"Prêt"),[groupPay,setGroupPay]=useState<string|null>(null),[net,setNet]=useState(last?String(BigInt(last.result.reward)-BigInt(last.debit)):"0");
 const [balance,setBalance]=useState(profile.balance),[bonus,setBonus]=useState(last?.result.freeAwarded??0);
 const token=useRef(0),working=useRef(false),actual=useRef<TurnRecord|null>(null),active=useRef(foreground&&selected),playRef=useRef(play);playRef.current=play;
 const speed=profile.settings.animation==="reduced"?0:profile.settings.animation==="fast"?.55:1;
 const free=profile.free?.remaining??0,bet=free?BigInt(profile.free!.stake):(()=>{try{return parseMoney(stake)}catch{return 0n}})();
 // Compact board for short phones; never smaller than 250px unless available width is smaller.
 const boardWidth=Math.floor(Math.min(width-34,430,Math.max(245,height-500))),buttonSize=height<760?100:109;
 const finish=(t:TurnRecord)=>{
  setHigh(new Set());setRemove(new Set());setMotion(0);setTiles(initialTiles(t.result.finalGrid));setTotal(t.result.reward);
  setMult(t.result.nextMultiplier??"1");setScatters(t.result.scatters??0);setCascade(t.result.frames.length);setGroups(t.result.frames.reduce((a,f)=>a+f.groups.length,0));
  setGroupPay(null);setNet(String(BigInt(t.result.reward)-BigInt(t.debit)));setBalance(t.balance);setBonus(t.result.freeAwarded);
  setNote(t.result.freeAwarded?"Tours gratuits obtenus":"Tour terminé");setPlaying(false);working.current=false;actual.current=null;
 };
 useEffect(()=>{
  active.current=foreground&&selected;
  if(!active.current&&working.current&&actual.current){token.current++;finish(actual.current);}
 },[foreground,selected]);
 useEffect(()=>{if(!working.current)setBalance(profile.balance)},[profile.balance]);
 useEffect(()=>{if(selected&&!working.current&&last){finish(last)}},[selected,last?.id]);
 useEffect(()=>()=>{token.current++;working.current=false;},[]);
 const run=async()=>{
  if(working.current||busy||!active.current)return;
  if(bet<100n||(!free&&bet>BigInt(profile.balance))) {setError("Mise non disponible.");return;}
  working.current=true;setPlaying(true);setError("");setNote(free?"Tour gratuit":"Lancement");setTotal("0");setMult("1");setScatters(0);setCascade(0);setGroups(0);setBonus(0);setGroupPay(null);setNet("0");setBalance(String(BigInt(profile.balance)-(free?0n:bet)));playRef.current("tap");
  const current=++token.current;
  const wait=async(ms:number)=>{await pause(Math.max(0,ms*speed));if(current!==token.current||!active.current)throw Error("animation-cancelled");};
  try{
   const t=await update(p=>{const r=playTurn(p,prism,difficulty,bet,secureRandom(),uniqueId());return {profile:r.profile,value:r.turn}});
   actual.current=t;
   if(!active.current||current!==token.current){finish(t);return;}
   const r=t.result;let sum=0n,count=0;
   setMotion(440*speed);setTiles(initialTiles(r.initialGrid??r.frames[0]?.grid??r.finalGrid,true).map(x=>({...x,id:current+"-"+x.id})));
   // force first drop even when keys match the previous round.
   setScatters((r.initialGrid??r.finalGrid).flat().filter(x=>x==="scatter").length);playRef.current("drop");
   await wait(460);playRef.current("collision");
   for(let i=0;i<r.frames.length;i++){
    const f=r.frames[i];setCascade(i+1);
    for(const g of f.groups){
     const key=new Set(g.cells.map(c=>cellKey(c.row,c.col)));setHigh(key);setMult(g.multiplierNumerator);setGroupPay(money(g.reward));setNote(prism.symbols.find(s=>s.id===g.symbol)?.name+" · "+g.cells.length+" cristaux");
     sum+=BigInt(g.reward);setTotal(String(sum));setGroups(++count);playRef.current("collision");
     await wait(410);setMult(String(BigInt(g.multiplierNumerator)*2n));
    }
    const removed=new Set(f.groups.flatMap(g=>g.cells.map(c=>cellKey(c.row,c.col))));setHigh(removed);setRemove(removed);setMotion(430*speed);setNote("Cascade "+(i+1));playRef.current("shatter");
    if(profile.settings.vibrations) Vibration.vibrate(24);
    await wait(270);setRemove(new Set());setHigh(new Set());
    // Moves are generated by the mathematical gravity strategy. Retained IDs keep their animated position.
    setTiles((f.moves??initialTiles(f.after??r.finalGrid)).map(x=>({...x,id:current+"-"+x.id})));setMotion(440*speed);setScatters((f.after??r.finalGrid).flat().filter(x=>x==="scatter").length);playRef.current("drop");
    await wait(460);playRef.current("collision");
   }
   if(r.freeAwarded){setBonus(r.freeAwarded);setNote(r.scatters+" Scatters · "+r.freeAwarded+" tours gratuits");playRef.current("scatter");await wait(550);playRef.current("bonus");}
   finish(t);
  }catch(e){if(String(e).includes("animation-cancelled")){if(actual.current)finish(actual.current);return;}setError(String(e));setPlaying(false);working.current=false;setBalance(usePlayer.getState().profile?.balance??profile.balance);setNote("Tour non lancé");}
 };
 const adjust=(dir:number)=>{if(playing||free)return;const presets=difficulty.bet.presets.map(BigInt);const next=dir>0?presets.find(v=>v>bet):[...presets].reverse().find(v=>v<bet);if(next!==undefined)setStake(toInput(next));play("tap");};
 const invalid=bet<100n||(!free&&bet>BigInt(profile.balance));
 return <ScrollView testID="machine-screen" showsVerticalScrollIndicator={false} contentContainerStyle={{alignItems:"center",paddingHorizontal:10,paddingTop:5,paddingBottom:5,gap:6}}>
   <View style={{width:boardWidth+12,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
    <View><Label>Multiplicateur</Label><Text numberOfLines={1} adjustsFontSizeToFit style={{fontWeight:"600",fontSize:35,letterSpacing:-1.6,color:P.ink,maxWidth:boardWidth*.48}}>×{compact(mult,13)}</Text></View>
    <View style={{alignItems:"flex-end",flex:1}}><Label>Total du tour</Label><Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:27,fontWeight:"600",fontVariant:["tabular-nums"],color:P.ink,maxWidth:boardWidth*.5}}>{compact(money(total))}</Text><Txt style={styles.small}>crédits</Txt></View>
   </View>
   <View style={{width:boardWidth+12,flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:2}}><Txt style={{fontSize:12,color:P.muted}}>Cascade {cascade}   ·   {groups} {groups===1?"groupe":"groupes"}</Txt><Pressable accessibilityRole="button" accessibilityLabel="Règles et probabilités" style={{padding:5}} onPress={()=>setInfo(true)}><Icon name="info" size={20}/></Pressable></View>
   <Board width={boardWidth} tiles={tiles} high={high} remove={remove} ms={motion} labels={profile.settings.colorblind} low={profile.settings.quality==="standard"}/>
   <View style={{width:boardWidth+12,flexDirection:"row",gap:6}}>
    <View style={{flex:1,backgroundColor:"#ffffffd9",borderRadius:10,borderWidth:1,borderColor:P.border,padding:8,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><Label>Scatters</Label><Txt style={{fontSize:17,fontWeight:"600"}}>{scatters}</Txt></View>
    <View style={{flex:1.35,backgroundColor:free||bonus?"#e6e9e7":"#ffffffd9",borderRadius:10,borderWidth:1,borderColor:P.border,padding:8,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><Label style={{fontSize:width<380?9:10,letterSpacing:width<380?.7:1.55}}>Tours gratuits</Label><Txt style={{fontSize:17,fontWeight:"600"}}>{free}</Txt></View>
   </View>
   <View style={{width:boardWidth+12,minHeight:30,justifyContent:"center",alignItems:"center"}}><Txt style={{fontSize:12,textAlign:"center",color:P.muted}}>{bonus>0&&!playing?("+"+bonus+" tours gratuits"):note}{groupPay!==null?" · "+compact(groupPay)+" crédits":""}</Txt>{!playing&&last&&<Txt style={{fontSize:12,color:BigInt(net)>0n?P.positive:BigInt(net)<0n?P.negative:P.muted}}>Résultat net : {BigInt(net)>0n?"+":""}{compact(money(net))}</Txt>}</View>
   <View style={{flexDirection:"row",alignItems:"center",justifyContent:"center",width:boardWidth+12,gap:14}}>
    <View style={{flex:1,alignItems:"center",gap:4}}><Pressable accessibilityRole="button" accessibilityLabel="Diminuer la mise" disabled={playing||!!free||bet<=100n} onPress={()=>adjust(-1)} style={({pressed})=>({width:49,height:49,borderRadius:25,borderWidth:1,borderColor:P.border,backgroundColor:pressed?"#dce0df":"#fafaf9",justifyContent:"center",alignItems:"center",opacity:playing||free||bet<=100n?.4:1})}><Txt style={{fontSize:29,lineHeight:34}}>−</Txt></Pressable><Label>Mise</Label></View>
    <Pressable testID="spin" accessibilityRole="button" accessibilityLabel={free?"Lancer un tour gratuit":"Lancer un tour"} disabled={playing||busy||invalid} onPress={()=>void run()} style={({pressed})=>({width:buttonSize,height:buttonSize,opacity:playing||busy||invalid?.45:1,transform:[{scale:pressed?.94:1}],justifyContent:"center",alignItems:"center"})}><Image source={launch} resizeMode="contain" style={{width:"100%",height:"100%"}} fadeDuration={0}/><View style={{position:"absolute",bottom:5,paddingHorizontal:7,paddingVertical:2,backgroundColor:"#30363b",borderRadius:5}}><Text style={{fontSize:9,fontWeight:"700",color:"#fff",letterSpacing:.7}}>{playing?"EN COURS":free?"GRATUIT":"LANCER"}</Text></View></Pressable>
    <View style={{flex:1,alignItems:"center",gap:4}}><Pressable accessibilityRole="button" accessibilityLabel="Augmenter la mise" disabled={playing||!!free} onPress={()=>adjust(1)} style={({pressed})=>({width:49,height:49,borderRadius:25,borderWidth:1,borderColor:P.border,backgroundColor:pressed?"#dce0df":"#fafaf9",justifyContent:"center",alignItems:"center",opacity:playing||free?.4:1})}><Txt style={{fontSize:27,lineHeight:34}}>+</Txt></Pressable><Label>Mise</Label></View>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel="Saisir une mise personnalisée" disabled={playing||!!free} onPress={()=>{setDraft(toInput(bet));setCustom(true)}} style={{minHeight:32,paddingHorizontal:22,justifyContent:"center",borderRadius:10,borderWidth:1,borderColor:P.border,backgroundColor:"#ffffffd9"}}><Txt style={{fontWeight:"600",fontSize:15}}>{money(bet)} crédits {free?"· référence":"· modifier"}</Txt></Pressable>
   {invalid&&!playing&&<Txt style={{fontSize:12,color:P.negative,textAlign:"center"}}>Solde insuffisant ou mise invalide.</Txt>}
   {BigInt(profile.balance)<100n&&!free&&!playing&&<Button secondary onPress={()=>void update(p=>({profile:grantPracticeCredits(p,uniqueId()),value:null})).catch(e=>setError(String(e)))}>Ajouter 10 000 crédits gratuits</Button>}
   {!!error&&<Txt style={{fontSize:12,color:P.negative,textAlign:"center"}}>{error}</Txt>}
   <Modal visible={custom} transparent animationType="fade" onRequestClose={()=>setCustom(false)}><View style={{flex:1,backgroundColor:"#0006",justifyContent:"center",padding:24}}><Panel style={{gap:12}}><Text style={styles.h2}>Mise virtuelle</Text><TextInput accessibilityLabel="Montant de la mise" value={draft} onChangeText={setDraft} keyboardType="decimal-pad" style={{borderWidth:1,borderColor:P.border,borderRadius:10,padding:12,fontSize:18,color:P.ink}}/><Txt style={styles.small}>Minimum : 1 crédit. Aucun achat ni valeur réelle.</Txt><Button onPress={()=>{try{const b=parseMoney(draft);if(b<100n||b>BigInt(profile.balance))throw Error("Mise hors limites");setStake(draft);setCustom(false);setError("")}catch(e){setError(String(e));setCustom(false)}}}>Valider</Button><Button secondary onPress={()=>setCustom(false)}>Annuler</Button></Panel></View></Modal>
   <Modal visible={info} transparent animationType="fade" onRequestClose={()=>setInfo(false)}><View style={{flex:1,backgroundColor:"#0006",justifyContent:"center",padding:24}}><Panel style={{gap:12,maxHeight:"85%"}}><Text style={styles.h2}>Règles de Prism Nexus</Text><ScrollView><Txt>5 cristaux identiques adjacents (horizontalement ou verticalement). Après chaque groupe, le multiplicateur double, sans plafond de gain. Les Scatters comptés à la fin du tour sont uniques. Les tours gratuits conservent la mise de référence et peuvent déclencher d'autres tours gratuits.{"\n\n"}3 · 10 tours gratuits{"\n"}4 · 15{"\n"}5 · 20{"\n"}6 · 25{"\n"}7+ · 30{"\n\n"}Poids : chaque cristal 125/1012 ; Scatter 12/1012. Le gain de base d'un groupe de cinq est 1,92 × mise, six 2,88 ×, sept 4,80 ×, huit 7,80 ×, neuf 12 ×, dix 19,2 ×, douze 33,6 ×, quinze 72 ×, vingt 180 ×, trente 600 ×, quarante 1200 ×, 49 2400 ×. Le palier inférieur s'applique entre ces valeurs. Résultat net = gains − débit. Aucun RTP certifié.</Txt></ScrollView><Button onPress={()=>setInfo(false)}>Fermer</Button></Panel></View></Modal>
 </ScrollView>
}
