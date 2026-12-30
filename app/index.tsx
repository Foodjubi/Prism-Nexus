import {TimedGame} from "../src/v5/TimedGame";
import type {JourneyId} from "../src/v43/games";
import React,{useEffect,useRef,useState} from "react";
import {View,Text,ImageBackground,Pressable,StyleSheet,ActivityIndicator,Platform,BackHandler,Alert} from "../src/v43/native";
import {SafeAreaView} from "react-native-safe-area-context";
import * as Linking from "expo-linking";
import {usePlayer} from "../src/stores/player";
import {formatMoney} from "../src/core/money";
import {P,Label,Txt,Button,Icon,compact} from "../src/v3/ui";
import {ThemeProvider,closeLocalOverlay,Material} from "../src/v43/theme";
import {themes} from "../src/v42/art";
import {palettes,type ThemeId} from "../src/v43/appearance";
import {marble,splash} from "../src/v4/art";
import {expansionIds,type ExpansionId} from "../src/v43/games";
import {Plinko} from "../src/v42/Plinko";
import {arcadeFor,cosmeticSnapshot,mergePacks} from "../src/v42/state";
import {validateArcade,upgradeArcade,type ArcadeConfig,type PackId} from "../src/v42/config";
import {useForeground} from "../src/v3/foreground";
import {Machine4} from "../src/v4/Machine";
import {Machine as LegacyMachine} from "../src/v3/Machine";
import {Home,Wheel,Shop,Collection4,History4,Profile4,type Page} from "../src/v4/Screens";
import {OnlineAccount,Rankings,Admin4,VerifiedMachine,VerifiedPlinko,VerifiedExpansion} from "../src/v4/OnlineScreens";
import {useOnline,handleOAuth,syncPersonal,fetchConfigs,api} from "../src/v4/online";
import {validateConfig} from "../src/v4/config";
import {Settings} from "../src/v3/Settings";
import {usePrismAudio} from "../src/v3/audio";
const tabs=[["home","Accueil","machine"],["shop","Boutique","shop"],["history","Historique","history"],["collection","Collection","collection"],["rankings","Classements","info"],["profile","Profil","settings"]] as const;
export default function App(){
 const {profile,loading,error,load,create,update,busy}=usePlayer();const [page,setPage]=useState<Page>("home"),[failure,setFailure]=useState("");const audio=usePrismAudio();const online=useOnline();const foreground=useForeground();
 const lastSynced=useRef(""),packSync=useRef(false),stack=useRef<Page[]>([]);const [preview,setPreview]=useState<ThemeId|null>(null);
 const go=(p:Page)=>{if(p!==page){audio.play("page");if(p==="home")stack.current=[];else stack.current.push(page);setPage(p)}};
 useEffect(()=>{const back=()=>{if(closeLocalOverlay())return true;const previous=stack.current.pop();if(previous){setPage(previous);return true;}if(page!=="home"){setPage("home");return true;}if(preview){setPreview(null);return true;}Alert.alert("Quitter Prism Nexus ?","Les parties enregistrées restent sauvegardées.",[{text:"Annuler",style:"cancel"},{text:"Quitter",style:"destructive",onPress:()=>BackHandler.exitApp()}]);return true};const subscription=BackHandler.addEventListener("hardwareBackPress",back);const key=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!e.defaultPrevented&&page!=="home"&&!document.querySelector('[aria-modal="true"]')){e.preventDefault();back()}};if(Platform.OS==="web")document.addEventListener("keydown",key);return()=>{subscription.remove();if(Platform.OS==="web")document.removeEventListener("keydown",key)}},[page,preview]);
 const equipped=(profile?.equippedSlots?.theme&&profile.inventory.includes(profile.equippedSlots.theme)&&profile.equippedSlots.theme in themes?profile.equippedSlots.theme:"standard") as ThemeId;const currentTheme=preview??equipped,palette=palettes[currentTheme];
 useEffect(()=>{void(async()=>{await load();const s=usePlayer.getState();if(!s.profile&&!s.error)await create("Joueur");})().catch(e=>setFailure(String(e)));},[load,create]);
 useEffect(()=>{const on=(url:string)=>void handleOAuth(url).catch(e=>setFailure(String(e)));const sub=Linking.addEventListener("url",e=>on(e.url));void Linking.getInitialURL().then(u=>{if(u)on(u)});if(Platform.OS==="web"&&typeof location!=="undefined")on(location.href);return()=>sub.remove()},[]);
 useEffect(()=>{if(!online.session||!profile||busy)return;const key=profile.id+":"+profile.v4?.profileRevision;if(lastSynced.current===key)return;lastSynced.current=key;void syncPersonal(profile).catch(()=>{lastSynced.current=""});},[online.session,profile?.v4?.profileRevision,busy]);
 useEffect(()=>{if(!online.session)return;void fetchConfigs().then(cs=>{if(cs.length&&!usePlayer.getState().busy)void update(q=>{for(const c of cs)q.v4!.configs[c.id]=validateConfig(c);return{profile:q,value:null}})}).catch(()=>{});},[online.session,update]);
 useEffect(()=>{if(!online.session||!profile||!foreground||busy)return;let cancelled=false;
  const sync=async()=>{if(cancelled||packSync.current||usePlayer.getState().busy)return;packSync.current=true;try{
   const current=usePlayer.getState().profile;if(!current)return;
   const remote=await api<{owned:PackId[];equipped:PackId|null;updatedAt:number}>("syncPacks",cosmeticSnapshot(current));
   const conf=page==="home"||page==="shop"||page==="profile"?await api<ArcadeConfig>("arcadeConfig",{client:"v43"}).then(upgradeArcade).catch(()=>null):null;
   const latest=usePlayer.getState().profile;if(!latest||cancelled||usePlayer.getState().busy||latest.id!==current.id)return;
   const merged=mergePacks(latest,remote);const changed=JSON.stringify(cosmeticSnapshot(merged))!==JSON.stringify(cosmeticSnapshot(latest))||!!conf&&arcadeFor(latest).config.version!==conf.version;
   if(changed)await update(q=>{const n=mergePacks(q,remote);if(conf)n.v4!.arcade!.config=conf;return{profile:n,value:null}});
  }catch{}finally{packSync.current=false}};
  void sync();const interval=setInterval(()=>void sync(),60000);return()=>{cancelled=true;clearInterval(interval)};
 },[online.session,profile?.v4?.profileRevision,busy,foreground,update,page]);
 if(loading||!profile)return <ThemeProvider equipped={equipped} preview={preview} setPreview={setPreview} simplified={profile?.settings.quality==="standard"} reduceMotion={profile?.settings.animation==="reduced"} foreground={foreground}><ImageBackground source={themes[currentTheme].background??splash} resizeMode="cover" style={{flex:1,justifyContent:"space-between",padding:24,backgroundColor:P.paper}}><View style={{alignItems:"center",paddingTop:55}}><Text style={{fontSize:36,fontWeight:"300",letterSpacing:5,color:P.ink}}>PRISM</Text><Text style={{fontSize:23,fontWeight:"600",letterSpacing:8,color:P.ink}}>NEXUS</Text><Label>Foodjubi</Label></View><View style={{alignItems:"center",gap:12,paddingBottom:25}}>{error||failure?<><Txt>{error||failure}</Txt><Button onPress={()=>{setFailure("");void load().then(()=>{if(!usePlayer.getState().profile&&!usePlayer.getState().error)void create("Joueur").catch(e=>setFailure(String(e)))})}}>Réessayer</Button></>:<ActivityIndicator color={P.ink}/>}</View></ImageBackground></ThemeProvider>;
 const active=expansionIds.includes(page as ExpansionId)?"home":page.startsWith("online-")?"profile":page==="crystal-rush"||page==="abyssal-surge"||page==="plinko"||page==="wheel"||page==="legacy"?"home":page==="settings"||page==="admin"||page==="online-crystal"||page==="online-abyss"||page==="online-plinko"?"profile":page;
 return <ThemeProvider equipped={equipped} preview={preview} setPreview={setPreview} simplified={profile?.settings.quality==="standard"} reduceMotion={profile?.settings.animation==="reduced"} foreground={foreground}><View testID="app-theme" accessibilityLabel={"Thème "+currentTheme} style={{flex:1,height:"100%",overflow:"hidden",backgroundColor:palette.deep,alignItems:"center"}}><ImageBackground source={themes[currentTheme].background??marble} resizeMode="cover" style={{flex:1,width:"100%",maxWidth:540,overflow:"hidden",backgroundColor:P.paper}}>{currentTheme==="ocean"&&<View pointerEvents="none" style={{...StyleSheet.absoluteFillObject,backgroundColor:"#08272e",opacity:.72}}/>}<SafeAreaView edges={["top","bottom"]} style={{flex:1}}>
 <View style={{paddingHorizontal:16,paddingTop:7,paddingBottom:8,borderBottomWidth:StyleSheet.hairlineWidth,borderColor:"#9ca0a0",flexDirection:"row",alignItems:"center",gap:9,backgroundColor:palette.surface}}><Material opacity={.13} radius={0}/>
  <Pressable onPress={()=>go("home")} accessibilityRole="button" accessibilityLabel="Accueil" style={{flexShrink:0}}><Text style={{fontWeight:"300",fontSize:21,letterSpacing:2.4,color:P.ink,lineHeight:25}}>PRISM</Text><Text style={{fontWeight:"700",fontSize:11,letterSpacing:5,color:P.ink,lineHeight:13}}>NEXUS</Text></Pressable>
  <View style={{flex:1,alignItems:"center",paddingLeft:5}}><Label>Crédits personnels</Label><Text testID="balance" numberOfLines={1} adjustsFontSizeToFit style={{fontSize:21,fontWeight:"700",fontVariant:["tabular-nums"],color:P.ink,maxWidth:"100%"}}>{compact(formatMoney(profile.balance),22)}</Text></View>
  <Pressable accessibilityRole="button" accessibilityLabel={profile.settings.muted?"Activer le son":"Couper le son"} disabled={busy} onPress={()=>void update(p=>{p.settings.muted=!p.settings.muted;return {profile:p,value:null}}).catch(()=>{})} style={{height:44,width:44,borderRadius:23,justifyContent:"center",alignItems:"center",borderColor:P.border,borderWidth:1,backgroundColor:palette.raised}}><Icon name={profile.settings.muted?"mute":"sound"} size={22}/></Pressable>
 </View>
 {preview&&<View style={{backgroundColor:palette.raised,padding:7,flexDirection:"row",alignItems:"center",gap:9}}><Txt style={{flex:1,fontSize:12}}>Aperçu temporaire · {themes[preview].title}</Txt><Button secondary onPress={()=>setPreview(null)}>Terminer</Button></View>}
 {failure&&<Pressable onPress={()=>setFailure("")} style={{backgroundColor:"#f8dedb",padding:8}}><Txt style={{fontSize:12}}>{failure} · fermer</Txt></Pressable>}
 <View style={{flex:1}}>{page==="home"?<Home profile={profile} go={go}/>:page==="crystal-rush"||page==="abyssal-surge"?<Machine4 key={page+":"+profile.id} profile={profile} id={page} play={audio.play} back={()=>go("home")}/>:page==="prism-fusion"?<Machine4 key={page+":"+profile.id} profile={profile} id="crystal-rush" fusion play={audio.play} back={()=>go("home")}/>:expansionIds.includes(page as ExpansionId)?<TimedGame key={page+":"+profile.id} profile={profile} id={page as JourneyId} play={audio.play} back={()=>go("home")}/>:page==="plinko"?<Plinko profile={profile} play={audio.play} back={()=>go("home")}/>:page==="wheel"?<Wheel profile={profile} go={go} play={audio.play}/>:page==="shop"?<Shop profile={profile} go={go}/>:page==="collection"?<Collection4 profile={profile}/>:page==="history"?<History4 profile={profile}/>:page==="rankings"?<Rankings/>:page==="settings"?<Settings profile={profile} audio={audio}/>:page==="legacy"?<LegacyMachine profile={profile} selected play={audio.play}/>:page==="admin"?<Admin4/>:page.startsWith("online-")&&expansionIds.includes(page.slice(7) as ExpansionId)?<VerifiedExpansion key={page} profile={profile} id={page.slice(7) as ExpansionId} play={audio.play} back={()=>go("profile")}/>:page==="online-plinko"?<VerifiedPlinko profile={profile} play={audio.play} back={()=>go("profile")}/>:page==="online-crystal"||page==="online-abyss"?<VerifiedMachine profile={profile} id={page==="online-crystal"?"crystal-rush":"abyssal-surge"} play={audio.play} back={()=>go("profile")}/>:<Profile4 profile={profile} go={go} online={<OnlineAccount p={profile} go={go}/>}/>}</View>
 <View style={{flexDirection:"row",borderTopWidth:1,borderColor:P.border,backgroundColor:palette.raised,paddingHorizontal:5,paddingTop:4,paddingBottom:3}}><Material opacity={.13} radius={0}/>{tabs.map(([id,text,icon])=><Pressable testID={"tab-"+id} key={id} accessibilityRole="tab" accessibilityState={{selected:active===id}} accessibilityLabel={text} onPress={()=>go(id)} style={{flex:1,alignItems:"center",justifyContent:"center",height:56,gap:3}}><View style={{width:42,height:27,alignItems:"center",justifyContent:"center",borderRadius:11,backgroundColor:active===id?palette.surface:"transparent"}}><Icon name={icon} color={active===id?P.ink:P.muted} size={21}/></View><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:10,fontWeight:active===id?"700":"500",color:active===id?P.ink:P.muted,maxWidth:"100%"}}>{text}</Text><View style={{height:2,width:22,backgroundColor:active===id?palette.accent:"transparent",borderRadius:2}}/></Pressable>)}</View>
 </SafeAreaView></ImageBackground></View></ThemeProvider>
}
