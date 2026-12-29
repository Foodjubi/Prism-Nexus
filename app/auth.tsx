import React,{useEffect} from "react";
import {ActivityIndicator,View} from "react-native";
import {useRouter,useLocalSearchParams} from "expo-router";
import * as Linking from "expo-linking";
import {handleOAuth} from "../src/v4/online";
export default function Auth(){const r=useRouter(),params=useLocalSearchParams<{code?:string}>();useEffect(()=>{void(async()=>{try{if(params.code)await handleOAuth("prismnexus://auth?code="+encodeURIComponent(params.code));else{const u=await Linking.getInitialURL();if(u)await handleOAuth(u)}}finally{r.replace("/")}})()},[params.code,r]);return <View style={{flex:1,alignItems:"center",justifyContent:"center"}}><ActivityIndicator/></View>}
