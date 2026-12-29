import {useEffect,useRef,useState,useCallback} from "react";
import {Asset} from "expo-asset";
import {usePlayer} from "../stores/player";
import {tracks,effects} from "./tracks";
import {useForeground} from "./foreground";
export type EffectName=keyof typeof effects;
const uri=(source:number|string)=>typeof source==="string"?source:Asset.fromModule(source).uri;
export const nextTrack=(current:number,shuffle:boolean,random=Math.random)=>{
 if(!shuffle)return (current+1)%tracks.length;
 const pick=Math.min(tracks.length-2,Math.floor(random()*(tracks.length-1)));
 return pick>=current?pick+1:pick;
};
export function usePrismAudio(){
 const p=usePlayer(s=>s.profile),update=usePlayer(s=>s.update),foreground=useForeground();
 const [track,setTrack]=useState(0),[playing,setPlaying]=useState(false),[engaged,setEngaged]=useState(false);
 const music=useRef<HTMLAudioElement|null>(null),fx=useRef<HTMLAudioElement|null>(null);
 const active=useRef(foreground),allowed=useRef(false),vol=useRef(0),nextRef=useRef(()=>{});
 const settings=p?.settings,saved=settings?.track??0;
 active.current=foreground;allowed.current=foreground&&!!settings&&!settings.muted&&settings.music>0;vol.current=settings&&!settings.muted?settings.effects:0;
 const choose=useCallback((idx:number)=>{
  if(idx<0||idx>=tracks.length)return;
  setTrack(idx);setEngaged(true);
  if(!usePlayer.getState().busy&&usePlayer.getState().profile)void update(q=>{q.settings.track=idx;return {profile:q,value:null}}).catch(()=>{});
 },[update]);
 const next=()=>choose(nextTrack(track,settings?.shuffle??false));
 nextRef.current=next;
 useEffect(()=>{if(p)setTrack(Math.min(tracks.length-1,Math.max(0,saved)))},[saved,p?.id]);
 useEffect(()=>{
  if(typeof Audio==="undefined")return;
  const m=new Audio(),f=new Audio();m.preload="auto";f.preload="auto";music.current=m;fx.current=f;
  const onPlay=()=>setPlaying(true),onPause=()=>setPlaying(false),onEnd=()=>{setPlaying(false);if(allowed.current)nextRef.current()};
  m.addEventListener("play",onPlay);m.addEventListener("pause",onPause);m.addEventListener("ended",onEnd);
  return()=>{m.pause();f.pause();m.removeAttribute("src");f.removeAttribute("src");m.load();f.load();music.current=null;fx.current=null};
 },[]);
 useEffect(()=>{
  const m=music.current;if(!m)return;
  m.pause();m.src=uri(tracks[track].asset);m.load();
  if(allowed.current&&engaged)void m.play().catch(()=>{});
 },[track]); 
 useEffect(()=>{
  const m=music.current,f=fx.current;if(!m||!f)return;
  m.volume=settings?.music??0;
  if(!allowed.current||!engaged){m.pause();if(!foreground||settings?.muted)f.pause();return;}
  if(m.paused)void m.play().catch(()=>{});
 },[foreground,engaged,settings?.music,settings?.muted]);
 useEffect(()=>{
  if(engaged||typeof document==="undefined")return;
  const start=()=>{setEngaged(true);if(allowed.current&&music.current){void music.current.play().catch(()=>{});}};
  document.addEventListener("pointerdown",start,{once:true});return()=>document.removeEventListener("pointerdown",start);
 },[engaged]);
 const play=useCallback((name:EffectName)=>{
  const f=fx.current;if(!f||!active.current||vol.current<=0)return;
  f.pause();f.src=uri(effects[name]);f.volume=vol.current;f.currentTime=0;
  if(active.current)void f.play().catch(()=>{});
 },[]);
 return {track,tracks,choose,next,play,playing};
}
