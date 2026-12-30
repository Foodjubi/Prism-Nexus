import React,{useEffect,useRef,useState} from "react";
import {Animated,Image,ImageBackground,Pressable,ScrollView,Text,View,useWindowDimensions} from "../v43/native";
import {P,Button,Panel,Label,Txt,styles} from "../v3/ui";
import {themes,packTheme,symbolAsset,type VisualTheme} from "./art";
import {Board4,tilesFor,cellKey} from "../v4/Board";
import {crystal,abyss} from "../v4/config";
import {blankPositions} from "../v4/engine";
import {gravityPlan} from "../engine/gravity";
import type {GravityMove,Grid} from "../engine/types";
import {trajectory} from "./plinko";
import {PlinkoBoard} from "./Plinko";
import {Victory,type VictoryInfo} from "./Victory";
import {arcadeFor,purchasePack,setPack} from "./state";
import type {PackId} from "./config";
import type {Profile} from "../core/profile";
import {displayMoney as formatMoney} from "../core/money";
import {usePlayer} from "../stores/player";
import {uniqueId} from "../services/random";
import {useTheme} from "../v43/theme";
import {useForeground} from "../v3/foreground";
const names:Record<PackId,string>={volcanic:"Pack Volcanique",snow:"Pack Enneigé",ocean:"Thème Océan"};
const contentNames:Record<string,string>={landscape:"Décor 3D",symbols:"Nouveaux symboles",controls:"Contrôles thématiques",particles:"Particules",sound:"Effets sonores originaux",victory:"Écran de victoire", "plinko-board":"Plateau Plinko","plinko-ball":"Bille 3D"};
export const packName=(id:PackId)=>names[id];
export function PackCard({id,price,owned,equipped,onPress}:{id:PackId;price:string;owned:boolean;equipped:boolean;onPress?:()=>void}){const t=themes[id],Wrapper=onPress?Pressable:View;return <Wrapper onPress={onPress} accessibilityRole={onPress?"button":undefined} accessibilityLabel={names[id]} style={{borderRadius:18,overflow:"hidden",borderWidth:1,borderColor:t.border}}><ImageBackground source={t.background} resizeMode="cover" style={{minHeight:139,backgroundColor:t.dark}}><View style={{backgroundColor:"#10202780",flex:1,padding:15,flexDirection:"row",alignItems:"center",gap:10}}><View style={{flex:1,gap:5}}><Text style={{fontWeight:"700",fontSize:21,color:"white"}}>{names[id]}</Text><Text style={{color:"#e5f1f3",fontSize:12}}>{"Application entière · univers complet"}</Text><Text style={{color:"#fff",fontWeight:"700",fontSize:13}}>{equipped?"Équipé":owned?"Possédé":formatMoney(price)+" crédits"}</Text><Text style={{color:"#fff",fontSize:12}}>{onPress?"Voir les aperçus ›":"Aperçu du pack"}</Text></View><Image source={id==="ocean"?symbolAsset(t,"nacre","whale"):t.ball} resizeMode="contain" style={{width:95,height:95}}/></View></ImageBackground></Wrapper>}
export function PackPreview({profile:p,id,back}:{profile:Profile;id:PackId;back:()=>void}){
 const {setPreview}=useTheme();
 const pack=arcadeFor(p).config.packs.find(x=>x.id===id)!,{width}=useWindowDimensions(),foreground=useForeground(),{update,busy}=usePlayer();const [game,setGame]=useState<"crystal-rush"|"abyssal-surge"|"plinko">(id==="ocean"?"abyssal-surge":"crystal-rush"),[message,setMessage]=useState(""),[victory,setVictory]=useState(false),[animating,setAnimating]=useState(false),[high,setHigh]=useState(new Set<string>()),[remove,setRemove]=useState(new Set<string>()),[stage,setStage]=useState(0);
 const theme=packTheme(id,pack.content,game),config=game==="crystal-rush"?crystal:abyss,plinko=arcadeFor(p).config.plinko,boardWidth=Math.min(width-72,360),height=boardWidth*.82;
 const group=[{row:1,col:1},{row:1,col:2},{row:2,col:1},{row:2,col:2},{row:3,col:1},...(game==="abyssal-surge"?[{row:0,col:1},{row:0,col:2},{row:3,col:2}]:[])];
 const makeGrid=():Grid=>Array.from({length:config.rows},(_,r)=>Array.from({length:config.cols},(_,c)=>group.some(g=>g.row===r&&g.col===c)?config.symbols[0].id:config.symbols[(r*3+c*5+1)%(config.symbols.length-1)].id));
 const [demoTiles,setDemoTiles]=useState<GravityMove[]>(()=>tilesFor(makeGrid()));
 const compatible=true;
 const x=useRef(new Animated.Value(boardWidth/2)).current,y=useRef(new Animated.Value(height/(plinko.rows+1)*.22)).current;
 const timers=useRef<ReturnType<typeof setTimeout>[]>([]),clear=()=>{timers.current.forEach(clearTimeout);timers.current=[];x.stopAnimation();y.stopAnimation()};
 useEffect(()=>()=>clear(),[]);useEffect(()=>{if(!foreground){clear();setAnimating(false);setHigh(new Set());setRemove(new Set());}},[foreground]);useEffect(()=>{clear();setAnimating(false);setHigh(new Set());setRemove(new Set());setStage(0);setDemoTiles(tilesFor(makeGrid()));x.setValue(boardWidth/2);y.setValue(height/(plinko.rows+1)*.22)},[game,boardWidth]);
 const play=()=>{if(animating||!compatible)return;setAnimating(true);
 if(game==="plinko"){const points=trajectory(Array.from({length:plinko.rows},(_,i)=>i%2?1:0),boardWidth,height);x.setValue(points[0].x);y.setValue(points[0].y);Animated.sequence(points.slice(1).map(pt=>Animated.parallel([Animated.timing(x,{toValue:pt.x,duration:Math.round(1400/plinko.rows),useNativeDriver:false}),Animated.timing(y,{toValue:pt.y,duration:Math.round(1400/plinko.rows),useNativeDriver:false})]))).start(()=>setAnimating(false));return;}
 const grid=makeGrid(),highlight=new Set(group.map(g=>cellKey(g.row,g.col)));setDemoTiles(tilesFor(grid));setHigh(highlight);
 let k=0;const g=gravityPlan(grid,group,()=>config.symbols[(++k)%(config.symbols.length-1)].id,stage+1);
 timers.current.push(setTimeout(()=>setRemove(highlight),280),setTimeout(()=>{setStage(s=>s+1);setRemove(new Set());setHigh(new Set());setDemoTiles(g.moves)},550),setTimeout(()=>setAnimating(false),1150))};
 const owned=p.inventory.includes(id),equipped=p.equippedSlots?.theme===id;
 const action=()=>void update(q=>({profile:!q.inventory.includes(id)?purchasePack(q,id,uniqueId()):setPack(q,q.equippedSlots?.theme===id?null:id),value:null})).then(()=>setMessage(owned?equipped?"Pack déséquipé":"Pack équipé":"Pack acquis. Vous pouvez l’équiper.")).catch(e=>setMessage(String(e)));
 const example:VictoryInfo={title:game==="crystal-rush"?"Crystal Rush":game==="abyssal-surge"?"Ocean Rush":"Plinko",stake:"1000",reward:"2500",credited:"2500",multiplier:"×2,5",details:[{label:"Décor",value:theme.title},{label:"Mode",value:"Démonstration visuelle · sans partie"}]};
 return <ScrollView testID="pack-preview" contentContainerStyle={{padding:14,gap:12,paddingBottom:24}}><Button secondary onPress={back}>‹ Retour à la boutique</Button><PackCard id={id} price={pack.price} owned={owned} equipped={equipped}/><Panel style={{gap:8}}><Text style={styles.h2}>Aperçu gratuit</Text><Txt style={styles.small}>Essayez les visuels sans mise, résultat aléatoire ni débit.</Txt><Button secondary onPress={()=>setPreview(id)}>Essayer le thème dans toute l’application</Button><View style={{flexDirection:"row",gap:5,flexWrap:"wrap"}}>{([["crystal-rush","Crystal Rush"],["abyssal-surge","Ocean Rush"],["plinko","Plinko"]] as const).map(([v,n])=><Button secondary={game!==v} onPress={()=>setGame(v)} key={v} style={{flex:1,paddingHorizontal:5}}>{n}</Button>)}</View></Panel>
 {compatible?<ImageBackground source={theme.background} resizeMode="cover" style={{borderRadius:15,overflow:"hidden",backgroundColor:theme.panel,alignItems:"center",padding:10,gap:10}}>{game==="plinko"?<PlinkoBoard theme={theme} config={plinko} width={boardWidth} height={height} animatedX={x} animatedY={y}/>:<Board4 config={config} width={boardWidth} tiles={demoTiles} high={high} remove={remove} positions={blankPositions(config)} duration={420} wave={false} sea={id==="ocean"} labels={p.settings.colorblind} theme={theme}/>}<View style={{width:65,height:65,borderRadius:35,backgroundColor:theme.dark,borderColor:theme.accent,borderWidth:2,alignItems:"center",justifyContent:"center"}}><Text style={{color:"white",fontWeight:"800"}}>▶</Text></View><Button disabled={animating} onPress={play}>{game==="plinko"?"Animer la bille":"Animer une cascade"}</Button>{pack.content.includes("victory")&&<Button secondary onPress={()=>setVictory(true)}>Aperçu de victoire</Button>}</ImageBackground>:<Panel><Txt>Aperçu indisponible.</Txt></Panel>}
 <Panel style={{gap:8}}><Label>Contenu du pack</Label>{pack.content.map(k=><Txt key={k}>• {contentNames[k]??k}</Txt>)}{compatible&&game!=="plinko"&&<View style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"center"}}>{config.symbols.map(s=><View key={s.id} style={{alignItems:"center",width:"25%"}}><Image source={symbolAsset(theme,s.asset,s.oceanAsset)} style={{width:62,height:62}}/><Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:10,color:P.ink}}>{id==="ocean"?s.oceanName??s.name:s.name}</Text></View>)}</View>}</Panel><Panel style={{gap:8}}><Label>{equipped?"Équipé":owned?"Possédé":"Non possédé"}</Label><Text style={styles.h2}>{formatMoney(pack.price)} crédits fictifs</Text><Button disabled={busy||!owned&&(!pack.available||BigInt(p.balance)<BigInt(pack.price))} onPress={action}>{equipped?"Déséquiper":owned?"Équiper":"Acheter le pack"}</Button>{!owned&&BigInt(p.balance)<BigInt(pack.price)&&<Txt style={styles.small}>Solde insuffisant.</Txt>}{!!message&&<Txt>{message}</Txt>}<Txt style={styles.small}>Cosmétique uniquement : aucune modification des probabilités ou récompenses.</Txt></Panel>{victory&&<Victory theme={theme} info={example} preview onClose={()=>setVictory(false)}/>}</ScrollView>
}
