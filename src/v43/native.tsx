// Uniform style resolution for existing screen primitives, including legacy UI.
import React from "react";
import * as RN from "react-native";
import {useTheme,resolveStyle,useThemedStyle} from "./theme";
export * from "react-native";
export const View=React.forwardRef<RN.View,RN.ViewProps>((p,ref)=><RN.View {...p} ref={ref} style={useThemedStyle(p.style)}/>);
export const Text=React.forwardRef<RN.Text,RN.TextProps>((p,ref)=><RN.Text {...p} ref={ref} style={useThemedStyle(p.style)}/>);
export const ScrollView=React.forwardRef<RN.ScrollView,RN.ScrollViewProps>((p,ref)=><RN.ScrollView {...p} ref={ref} style={useThemedStyle(p.style)} contentContainerStyle={useThemedStyle(p.contentContainerStyle)}/>);
export const TextInput=React.forwardRef<RN.TextInput,RN.TextInputProps>((p,ref)=>{const {id,palette}=useTheme();return <RN.TextInput {...p} ref={ref} placeholderTextColor={p.placeholderTextColor??palette.muted} style={[id!=="standard"&&{color:palette.ink,backgroundColor:palette.raised},useThemedStyle(p.style)]}/>});
export const Pressable=React.forwardRef<RN.View,RN.PressableProps>((p,ref)=>{const {id}=useTheme();return <RN.Pressable {...p} ref={ref} style={typeof p.style==="function"?s=>resolveStyle(id,(p.style as (s:RN.PressableStateCallbackType)=>RN.StyleProp<RN.ViewStyle>)(s)):resolveStyle(id,p.style)}/>});
export const ImageBackground=React.forwardRef<RN.ImageBackground,React.ComponentProps<typeof RN.ImageBackground>>((p,ref)=><RN.ImageBackground {...p} ref={ref} style={useThemedStyle(p.style)}/>);
export function Switch(p:RN.SwitchProps){const {id,palette}=useTheme();return <RN.Switch {...p} trackColor={id==="standard"?p.trackColor:{false:palette.raised,true:palette.accent}} thumbColor={id==="standard"?p.thumbColor:palette.highlight}/>}
