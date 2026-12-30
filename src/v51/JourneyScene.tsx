import React,{memo,useEffect,useState} from 'react';
import {View,Text,Image,StyleSheet} from '../v43/native';
import {useTheme} from '../v43/theme';
import {journeyArt,scenery} from './art';
import type {JourneyId} from '../v43/games';
type Motion={from:number;to:number;startedAt:number;duration:number;failed:boolean};
type Props={id:JourneyId;width:number;height:number;startedAt?:number;stage:number;motion?:Motion;foreground:boolean;reduced:boolean;quality:boolean;ended?:boolean;elapsedMs?:number};
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const ease=(t:number)=>t*t*(3-2*t);
const stages=[
 {at:0,label:'Plateforme',bg:'terrain'},{at:3000,label:'Ciel',bg:'sky'},{at:8000,label:'Nuages',bg:'highsky'},
 {at:15000,label:'Atmosphère',bg:'atmosphere'},{at:24000,label:'Espace',bg:'space'},{at:36000,label:'Lune',bg:'moon'},{at:50000,label:'Galaxie',bg:'galaxy'}
] as const;
const skyStages=[{at:0,label:'Piste de départ',bg:'terrain'},{at:2500,label:'Ascension',bg:'sky'},{at:7000,label:'Couche nuageuse',bg:'highsky'},{at:16000,label:'Au-dessus des nuages',bg:'highsky'}] as const;
export const JourneyScene=memo(function JourneyScene({id,width:w,height:h,startedAt,stage,motion,foreground,reduced,quality,ended,elapsedMs}:Props){
 const {id:theme,palette}=useTheme(),art=journeyArt[theme],chicken=id==='chicken-wheel',rocket=id==='rocket-rise',[clock,setClock]=useState(Date.now());
 useEffect(()=>{if(!foreground||startedAt===undefined&&!motion)return;let raf=0,last=0;setClock(Date.now());const loop=(t:number)=>{if(t-last>=(reduced?100:quality?8:33)){last=t;setClock(Date.now());}raf=requestAnimationFrame(loop);};raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf)},[foreground,startedAt,motion,reduced,quality]);
 const time=startedAt!==undefined?Math.max(0,clock-startedAt):elapsedMs??0;
 const transition=motion?clamp((clock-motion.startedAt)/motion.duration):1,moving=motion?motion.from+(motion.to-motion.from)*(reduced?1:ease(transition)):stage;

 const planeSize=Math.min(w*.32,h*.44),currentX=rocket?w*.5:Math.min(w*.67,w*.17+time*.021),currentY=Math.max(h*.31,h*.74-time*.015);
 const modelSize=chicken?Math.min(h*.43,118):planeSize;
 const phaseList=rocket?stages:skyStages;const phaseIdx=phaseList.reduce((n,e,i)=>time>=e.at?i:n,0);const phase=phaseList[Math.max(0,phaseIdx)],previous=phaseList[Math.max(0,phaseIdx-1)];
 const picture=(k:string)=>k==='terrain'?art.terrain:scenery[k as keyof typeof scenery];
 const opacity=phaseIdx>0?clamp((time-phase.at)/1250):1;
 const cloudOpacity=chicken?0:rocket?time<15000?clamp((time-2200)/2500)*(1-clamp((time-12500)/3500)):0:clamp((time-2000)/3000);
 const cloudY=rocket?((time*.026)%(h*.8))-h*.26:((time*.012)%(h*.55))-h*.20;
 const cloudX=-(time*.013%w);
 const trail=Array.from({length:24},(_,i)=>{const age=Math.min(time, i*300),x=currentX-(rocket?Math.sin(age/1400)*4:age*.021),y=currentY+age*.015;return{x,y};});
 const roadY=h*.64,roadColor=theme==='snow'?'#8497ab':theme==='volcanic'?'#332a2b':theme==='ocean'?'#27595e':'#41515a',roadOffset=(moving%1)*w*.16,chickenX=w*.32+(motion?.failed?Math.sin(transition*Math.PI*4)*6:Math.sin(transition*Math.PI)*w*.06);
 return <View testID="journey-scene" style={{width:w,height:h,borderRadius:18,overflow:'hidden',borderWidth:1,borderColor:palette.border,backgroundColor:'#0a203b'}}>
 <Image source={chicken?art.terrain:picture(previous.bg)} style={StyleSheet.absoluteFillObject} resizeMode="cover" fadeDuration={0}/>
 {!chicken&&phaseIdx>0&&<Image source={picture(phase.bg)} style={{...StyleSheet.absoluteFillObject,opacity}} resizeMode="cover" fadeDuration={0}/>}
 {!chicken&&cloudOpacity>0&&<View pointerEvents="none" style={{...StyleSheet.absoluteFillObject,opacity:cloudOpacity}}>{[0,1].map(i=><Image key={i} source={scenery['clouds-far']} style={{position:'absolute',width:w,height:h*.61,left:cloudX+i*w,top:cloudY}} resizeMode="stretch" fadeDuration={0}/>)}{[0,1].map(i=><Image key={i} source={scenery['clouds-near']} style={{position:'absolute',width:w,height:h*.48,left:-(time*.024%w)+i*w,top:cloudY+h*.35}} resizeMode="stretch" fadeDuration={0}/>)}</View>}
 {chicken?<><View style={{position:'absolute',top:roadY-17,left:0,right:0,height:h*.36,backgroundColor:roadColor,borderTopWidth:3,borderTopColor:'#d9cdb6'}}/>
 <View style={{position:'absolute',top:roadY+12,left:0,right:0,height:3,backgroundColor:'#ffffffaa'}}/>
 {Array.from({length:9},(_,i)=><View key={i} style={{position:'absolute',top:roadY+35,left:i*w*.16-roadOffset-25,width:w*.10,height:4,backgroundColor:'#ffedb9',borderRadius:3}}/>)}
 {Array.from({length:10},(_,i)=>{const x=w*.32+(i+1-moving)*w*.17;if(x<-30||x>w+30)return null;return <View key={i} style={{position:'absolute',top:roadY-24,left:x-12,alignItems:'center'}}><View style={{borderRadius:12,width:24,height:24,alignItems:'center',justifyContent:'center',backgroundColor:i<moving?'#29875b':'#27363de6',borderWidth:1,borderColor:'#efead8'}}><Text style={{fontWeight:'800',fontSize:10,color:'#fff'}}>{i+1}</Text></View><View style={{width:2,height:13,backgroundColor:'#e7dbc8'}}/></View>})}
 <View style={{position:'absolute',left:chickenX-modelSize/2,top:roadY-modelSize*.60-(motion&&!reduced&&!motion.failed?Math.sin(transition*Math.PI)*16:0),width:modelSize,height:modelSize}}>
 <Image source={art[id]} style={{width:modelSize,height:modelSize,transform:[{rotate:motion?.failed?'8deg':'0deg'}]}} resizeMode="contain" fadeDuration={0}/></View>
 {motion?.failed&&<View style={{position:'absolute',left:chickenX+25,top:roadY-56,width:23,height:38,backgroundColor:'#913a2d',borderColor:'#f6c0a3',borderWidth:2,borderRadius:6,transform:[{rotate:'15deg'}]}}/>}</>:
 <>{rocket&&time<3000&&<View style={{position:'absolute',bottom:0,left:w*.21,right:w*.21,height:h*.10,backgroundColor:'#3c535e',borderTopWidth:4,borderColor:'#bdcfd5',borderRadius:5}}/>}
 {time>0&&trail.slice(0,-1).map((a,i)=>{const b=trail[i+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.sqrt(dx*dx+dy*dy);if(len<.1||a.x<-10||a.y>h+10)return null;return <View key={i} style={{position:'absolute',left:(a.x+b.x)/2-len/2,top:(a.y+b.y)/2-1,width:len+1,height:rocket?3:2,borderRadius:3,backgroundColor:rocket?'#ffba62':'#ebfcff',opacity:1-i/27,transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>})}
 {rocket&&startedAt!==undefined&&quality&&!reduced&&!ended&&Array.from({length:9},(_,i)=><View key={i} style={{position:'absolute',left:currentX+(Math.sin(i*12+time/180)*5)-3,top:currentY+modelSize*.32+i*4,width:6+i*.6,height:6+i*.6,borderRadius:10,backgroundColor:i<3?'#ffb347':'#d9e6ef',opacity:1-i/10}}/>)}
 {!ended&&<Image source={art[id]} style={{position:'absolute',left:currentX-modelSize/2,top:currentY-modelSize/2,width:modelSize,height:modelSize,transform:[{rotate:rocket?'0deg':'-28deg'}]}} resizeMode="contain" fadeDuration={0}/>}
 {ended&&Array.from({length:quality?18:8},(_,i)=>{const a=i*Math.PI*2/(quality?18:8),r=14+(i%3)*10;return <View key={i} style={{position:'absolute',left:currentX+Math.cos(a)*r-4,top:currentY+Math.sin(a)*r-4,width:8,height:8,borderRadius:4,backgroundColor:i%3===0?'#fff5b4':i%3===1?'#ffbe61':'#f17b41',opacity:.88}}/>})}</>}
 <View style={{position:'absolute',top:8,left:9,borderRadius:7,backgroundColor:'#081827bc',paddingHorizontal:9,paddingVertical:5}}><Text style={{color:'#ffffff',fontWeight:'700',fontSize:11}}>{chicken?'Route · '+Math.min(10,Math.floor(moving)+1)+'/10':phase.label}</Text></View>
 <View style={{position:'absolute',right:8,bottom:9,left:8,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={{fontSize:11,fontWeight:'700',color:'#fff',backgroundColor:'#081827bb',paddingHorizontal:8,paddingVertical:4,borderRadius:6}}>{chicken?Math.floor(moving)+' étapes franchies':rocket?'Altitude virtuelle '+Math.floor(time/15)+' m':'Vol '+(time/1000).toFixed(1)+' s'}</Text>{ended&&!chicken&&<Text style={{fontSize:11,fontWeight:'700',color:'#fff',backgroundColor:'#913a2d',padding:5,borderRadius:6}}>Fin de manche</Text>}</View>
 </View>
});
