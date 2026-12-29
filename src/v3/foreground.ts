import {useEffect,useState} from "react";
import {AppState,Platform} from "react-native";
export function isForeground(){return AppState.currentState!=="background"&&AppState.currentState!=="inactive"&&(Platform.OS!=="web"||typeof document==="undefined"||document.visibilityState==="visible");}
export function useForeground(){
 const [active,setActive]=useState(isForeground);
 useEffect(()=>{
  let host=true;
  const refresh=()=>setActive(host&&isForeground());
  const sub=AppState.addEventListener("change",refresh);
  if(Platform.OS==="web"){
   const hostEvent=(e:Event)=>{host=(e as CustomEvent<boolean>).detail===true;refresh();};
   document.addEventListener("visibilitychange",refresh);window.addEventListener("prism:foreground",hostEvent);
   const blur=()=>setActive(false),focus=()=>refresh();
   window.addEventListener("pagehide",blur);window.addEventListener("pageshow",focus);
   return()=>{sub.remove();document.removeEventListener("visibilitychange",refresh);window.removeEventListener("prism:foreground",hostEvent);window.removeEventListener("pagehide",blur);window.removeEventListener("pageshow",focus);};
  }
  return()=>sub.remove();
 },[]);
 return active;
}
