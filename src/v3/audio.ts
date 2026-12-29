import {useEffect,useRef,useState,useCallback} from "react";
import {Platform} from "react-native";
import {useAudioPlayer,useAudioPlayerStatus,setAudioModeAsync,setIsAudioActiveAsync} from "expo-audio";
import {usePlayer} from "../stores/player";
import {tracks,effects} from "./tracks";
import {useForeground} from "./foreground";
export type EffectName=keyof typeof effects;
export const nextTrack=(current:number,shuffle:boolean,random= Math.random)=>{
 if(!shuffle)return (current+1)%tracks.length;
 const pick=Math.min(tracks.length-2,Math.floor(random()*(tracks.length-1)));
 return pick>=current?pick+1:pick;
};
export function usePrismAudio(){
 const p=usePlayer(s=>s.profile),update=usePlayer(s=>s.update),foreground=useForeground();
 const [track,setTrack]=useState(0),[engaged,setEngaged]=useState(Platform.OS!=="web");
 const music=useAudioPlayer(null),effect=useAudioPlayer(null);
 const status=useAudioPlayerStatus(music),ready=useRef(false),active=useRef(foreground),allow=useRef(false),volume=useRef(0),prev=useRef(-1),finishing=useRef(false);
 const saved=p?.settings.track??0;
 useEffect(()=>{if(!p)return;setTrack(Math.min(tracks.length-1,Math.max(0,saved)))},[saved,p?.id]);
 useEffect(()=>{void setAudioModeAsync({shouldPlayInBackground:false,interruptionMode:"doNotMix",playsInSilentMode:true,allowsRecording:false}).catch(()=>{});return()=>{try{music.pause();effect.pause()}catch{}}},[music,effect]);
 const settings=p?.settings;const audible=!!settings&&!settings.muted&&settings.music>0;
 active.current=foreground;allow.current=foreground&&audible&&engaged;volume.current=settings&&!settings.muted?settings.effects:0;
 const choose=useCallback((idx:number)=>{
  if(idx<0||idx>=tracks.length)return;
  setTrack(idx);setEngaged(true);
  if(!usePlayer.getState().busy&&usePlayer.getState().profile)void update(p=>{p.settings.track=idx;return {profile:p,value:null}}).catch(()=>{});
 },[update]);
 const next=()=>choose(nextTrack(track,settings?.shuffle??false));
 useEffect(()=>{if(settings?.muted||settings?.effects===0){try{effect.pause()}catch{}}else if(settings)effect.volume=settings.effects},[settings?.muted,settings?.effects,effect]);
 useEffect(()=>{
  if(!foreground){try{music.pause();effect.pause()}catch{};void setIsAudioActiveAsync(false).catch(()=>{});return;}
  void setIsAudioActiveAsync(true).catch(()=>{});
 },[foreground,music,effect]);
 useEffect(()=>{
  // Replace only one player, never create another playback stream.
  if(prev.current!==track){try{music.pause();music.replace(tracks[track].asset);music.loop=false;prev.current=track;ready.current=true;}catch{}}
  music.volume=settings?.music??0;
  if(!allow.current){try{music.pause()}catch{};return;}
  try{music.play()}catch{}
 },[track,audible,foreground,engaged,settings?.music,music]);
 useEffect(()=>{
  if(Platform.OS!=="web"||engaged)return;
  const start=()=>{setEngaged(true);if(active.current&&audible){try{music.play()}catch{}}};
  document.addEventListener("pointerdown",start,{once:true});return()=>document.removeEventListener("pointerdown",start);
 },[engaged,audible,music]);
 useEffect(()=>{
  if(!status.didJustFinish){finishing.current=false;return;}
  if(finishing.current||!allow.current)return;
  finishing.current=true;choose(nextTrack(track,settings?.shuffle??false));
 },[status.didJustFinish,track,settings?.shuffle,choose]);
 const play=useCallback((name:EffectName)=>{
  if(!active.current||volume.current<=0)return;
  try{effect.pause();effect.replace(effects[name]);effect.volume=volume.current;effect.loop=false;if(active.current)effect.play()}catch{}
 },[effect]);
 return {track,tracks,choose,next,play,playing:status.playing};
}
