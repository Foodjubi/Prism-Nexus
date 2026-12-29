import React,{createContext,useContext,useEffect,useState} from "react";
import {BackHandler,Image,StyleSheet,View as NativeView,Platform} from "react-native";
import {palettes,themeColor,type ThemeId} from "./appearance";
const textures={standard:require("../../assets/v43/standard-material.jpg"),volcanic:require("../../assets/v43/volcanic-material.jpg"),snow:require("../../assets/v43/snow-material.jpg"),ocean:require("../../assets/v43/ocean-material.jpg")};
const Context=createContext<{id:ThemeId;preview:ThemeId|null;setPreview:(id:ThemeId|null)=>void}>({id:"standard",preview:null,setPreview:()=>{}});
export function ThemeProvider({equipped,preview,setPreview,children}:{equipped:ThemeId;preview:ThemeId|null;setPreview:(v:ThemeId|null)=>void;children:React.ReactNode}){return <Context.Provider value={{id:preview??equipped,preview,setPreview}}>{children}</Context.Provider>}
export function useTheme(){const c=useContext(Context);return {...c,palette:palettes[c.id],texture:textures[c.id]};}
export function useThemedStyle<T>(style:T):T{const {id}=useTheme();return resolveStyle(id,style)}
export function resolveStyle<T>(id:ThemeId,style:T):T{if(id==="standard"||!style)return style;const flat=StyleSheet.flatten(style as any);if(!flat||typeof flat!=="object")return style;return Object.fromEntries(Object.entries(flat).map(([k,v])=>[k,themeColor(id,k,v)])) as T;}
export function Material({opacity=.38}:{opacity?:number}){const {texture}=useTheme();return <NativeView pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:"hidden",borderRadius:12}]}><Image source={texture} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:"100%",height:"100%",opacity}]}/></NativeView>}
// Hardware back listeners are registered in a child before the root. The root
// delegates to this explicit overlay stack, avoiding listener order dependence.
const backStack=new Map<symbol,()=>boolean>();
export function closeLocalOverlay(){for(const handler of [...backStack.values()].reverse())if(handler())return true;return false}
export function useLocalBack(enabled:boolean,handler:()=>void){useEffect(()=>{if(!enabled)return;const key=Symbol();backStack.set(key,()=>{handler();return true});return()=>{backStack.delete(key)}},[enabled,handler]);}
