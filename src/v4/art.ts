import {images as oldImages,marble,launch,splash} from "../v3/art";
export {marble,launch,splash};
export const art:Record<string,number>={...oldImages,
 quartz:require("../../assets/v4/quartz.png"),aquamarine:require("../../assets/v4/aquamarine.png"),jade:require("../../assets/v4/jade.png"),
 citrine:require("../../assets/v4/citrine.png"),onyx:require("../../assets/v4/onyx.png"),nacre:require("../../assets/v4/nacre.png"),
 fish:require("../../assets/v4/fish.png"),seahorse:require("../../assets/v4/seahorse.png"),octopus:require("../../assets/v4/octopus.png"),
 turtle:require("../../assets/v4/turtle.png"),shark:require("../../assets/v4/shark.png"),whale:require("../../assets/v4/whale.png"),
 "abyss-scatter":require("../../assets/v4/abyss-scatter.png"),
};
export const wheelImage=require("../../assets/v4/wheel.png");

export const oceanBackground=require("../../assets/v4/ocean.jpg");
