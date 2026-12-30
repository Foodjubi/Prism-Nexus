import React from "react";
import {Image} from "../v43/native";
import {useTheme} from "../v43/theme";
import {crystalArt} from "./art";
export function TokenIcon({size=16}:{size?:number}){const {id}=useTheme();return <Image accessibilityLabel="Jetons Prism" source={crystalArt[id].coin} resizeMode="contain" fadeDuration={0} style={{width:size,height:size,marginRight:2}}/>;}
