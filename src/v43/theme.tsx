import React,{createContext,useContext,useEffect,useMemo,useRef} from "react";
import {Animated,Image,Platform,StyleSheet,View as NativeView} from "react-native";
import {palettes,themeColor,materialPolicy,contrastInk,type ThemeId} from "./appearance";
const textures={standard:require("../../assets/v43/standard-material.jpg"),volcanic:require("../../assets/v43/volcanic-material.jpg"),snow:require("../../assets/v43/snow-material.jpg"),ocean:require("../../assets/v43/ocean-material.jpg")};
type ThemeContext={id:ThemeId;preview:ThemeId|null;setPreview:(id:ThemeId|null)=>void;simplified:boolean};
const Context=createContext<ThemeContext>({id:"standard",preview:null,setPreview:()=>{},simplified:false});
export function ThemeProvider({equipped,preview,setPreview,children,simplified=false,reduceMotion=false,foreground=true}:{equipped:ThemeId;preview:ThemeId|null;setPreview:(v:ThemeId|null)=>void;children:React.ReactNode;simplified?:boolean;reduceMotion?:boolean;foreground?:boolean}){
 const id=preview??equipped;const data=useMemo(()=>({id,preview,setPreview,simplified}),[id,preview,setPreview,simplified]);
 const previous=useRef(id),veil=useRef(new Animated.Value(0)).current;
 useEffect(()=>{const changed=previous.current!==id;previous.current=id;veil.stopAnimation();if(!changed||reduceMotion||!foreground){veil.setValue(0);return};veil.setValue(.50);const animation=Animated.timing(veil,{toValue:0,duration:180,useNativeDriver:Platform.OS!=="web"});animation.start();return()=>animation.stop()},[id,veil,reduceMotion,foreground]);
 return <Context.Provider value={data}><NativeView style={{flex:1,backgroundColor:palettes[id].deep}}>{children}<Animated.View accessible={false} pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:palettes[id].deep,opacity:veil}]}/></NativeView></Context.Provider>
}
export function useTheme(){const c=useContext(Context),palette=palettes[c.id];return {...c,palette,texture:textures[c.id],policy:materialPolicy(c.simplified),onDeep:contrastInk(palette.deep)};}
export function useThemedStyle<T>(style:T):T{const {id}=useTheme();return resolveStyle(id,style)}
export function resolveStyle<T>(id:ThemeId,style:T):T{if(id==="standard"||!style)return style;const flat=StyleSheet.flatten(style as any);if(!flat||typeof flat!=="object")return style;return Object.fromEntries(Object.entries(flat).map(([k,v])=>[k,themeColor(id,k,v)])) as T;}
export function Material({opacity=.38,radius=12}:{opacity?:number;radius?:number}){const {texture,policy}=useTheme();if(!policy.textures)return null;return <NativeView pointerEvents="none" style={[StyleSheet.absoluteFill,{overflow:"hidden",borderRadius:radius}]}><Image source={texture} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:"100%",height:"100%",opacity}]}/></NativeView>}
// Hardware back listeners are registered in a child before the root. The root
// delegates to this explicit overlay stack, avoiding listener order dependence.
const backStack=new Map<symbol,()=>boolean>();
export function closeLocalOverlay(){for(const handler of [...backStack.values()].reverse())if(handler())return true;return false}
export function useLocalBack(enabled:boolean,handler:()=>void){useEffect(()=>{if(!enabled)return;const key=Symbol();backStack.set(key,()=>{handler();return true});return()=>{backStack.delete(key)}},[enabled,handler]);}
