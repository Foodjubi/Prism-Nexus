// Uniform style resolution for existing screen primitives, including legacy UI.
import React from "react";
import * as RN from "react-native";
import {useTheme,resolveStyle,useThemedStyle} from "./theme";
import {TOKEN_MARK} from "../core/money";
import {crystalArt} from "../v51/art";
export * from "react-native";
function monetaryChildren(children:React.ReactNode,source:number):React.ReactNode {
 if(typeof children==="string"&&children.includes(TOKEN_MARK))return children.split(TOKEN_MARK).map((part,i)=><React.Fragment key={i}>{i>0&&<RN.Image source={source} accessibilityLabel="Jetons Prism" resizeMode="contain" fadeDuration={0} style={{width:14,height:14}}/>}{part}</React.Fragment>);
 if(Array.isArray(children))return children.map(c=>monetaryChildren(c,source));
 return children;
}
export const View=React.forwardRef<RN.View,RN.ViewProps>((p,ref)=><RN.View {...p} ref={ref} style={useThemedStyle(p.style)}/>);
export const Text=React.forwardRef<RN.Text,RN.TextProps>((p,ref)=>{const {id}=useTheme();return <RN.Text {...p} ref={ref} style={useThemedStyle(p.style)}>{monetaryChildren(p.children,crystalArt[id].coin)}</RN.Text>});
export const ScrollView=React.forwardRef<RN.ScrollView,RN.ScrollViewProps>((p,ref)=><RN.ScrollView {...p} ref={ref} style={useThemedStyle(p.style)} contentContainerStyle={useThemedStyle(p.contentContainerStyle)}/>);
export const TextInput=React.forwardRef<RN.TextInput,RN.TextInputProps>((p,ref)=>{const {id,palette}=useTheme();return <RN.TextInput {...p} ref={ref} placeholderTextColor={p.placeholderTextColor??palette.muted} style={[id!=="standard"&&{color:palette.ink,backgroundColor:palette.raised},useThemedStyle(p.style)]}/>});
export const Pressable=React.forwardRef<RN.View,RN.PressableProps>((p,ref)=>{const {id}=useTheme();return <RN.Pressable {...p} ref={ref} style={typeof p.style==="function"?s=>resolveStyle(id,(p.style as (s:RN.PressableStateCallbackType)=>RN.StyleProp<RN.ViewStyle>)(s)):resolveStyle(id,p.style)}/>});
export const ImageBackground=React.forwardRef<RN.ImageBackground,React.ComponentProps<typeof RN.ImageBackground>>((p,ref)=><RN.ImageBackground {...p} ref={ref} style={useThemedStyle(p.style)}/>);
export function Switch(p:RN.SwitchProps){const {id,palette}=useTheme();return <RN.Switch {...p} trackColor={id==="standard"?p.trackColor:{false:palette.raised,true:palette.accent}} thumbColor={id==="standard"?p.thumbColor:palette.highlight}/>}
