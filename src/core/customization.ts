export type CosmeticSlot =
  "avatar" | "board" | "gem" | "effect" | "button" | "background" | "theme" | "banner" | "title" | "badge";
export interface Cosmetic {
  id: string;
  name: string;
  nameEn: string;
  price: string;
  color: string;
  glyph: string;
  slot: CosmeticSlot;
  description: string;
  descriptionEn: string;
}
export const cosmetics: Cosmetic[] = [
  {id:"volcanic",name:"Pack Volcanique",nameEn:"Volcanic Pack",price:"1800000",color:"#c54f24",glyph:"◇",slot:"theme",description:"Obsidienne, braises et gemmes incandescentes",descriptionEn:"Obsidian, embers and glowing gems"},
  {id:"snow",name:"Pack Enneigé",nameEn:"Snow Pack",price:"1800000",color:"#70a9c8",glyph:"◇",slot:"theme",description:"Glace, givre, cristaux et neige",descriptionEn:"Ice, frost, crystals and snow"},
  {id:"ocean",name:"Océan",nameEn:"Ocean",price:"2500000",color:"#148b98",glyph:"◇",slot:"theme",description:"Transforme toute l’application en univers sous-marin",descriptionEn:"Underwater application theme"},
  {id:"frame-silver",name:"Cadre argent",nameEn:"Silver frame",price:"50000",color:"#9ea8b0",glyph:"◇",slot:"avatar",description:"Cadre métallique du profil",descriptionEn:"Metal profile frame"},
  {id:"banner-marble",name:"Bannière marbre",nameEn:"Marble banner",price:"100000",color:"#d4d7d2",glyph:"◇",slot:"banner",description:"Bannière claire et argentée",descriptionEn:"Silver marble banner"},
  {id:"title-explorer",name:"Explorateur",nameEn:"Explorer",price:"150000",color:"#375d76",glyph:"◇",slot:"title",description:"Titre de profil",descriptionEn:"Profile title"},
  {id:"badge-prism",name:"Insigne Prism",nameEn:"Prism badge",price:"200000",color:"#aa854b",glyph:"◇",slot:"badge",description:"Insigne de collection",descriptionEn:"Collection badge"},

  {
    id: "aura",
    name: "Aura spectrale",
    nameEn: "Spectral aura",
    price: "900000",
    color: "#a88dff",
    glyph: "✧",
    slot: "avatar",
    description: "Cadre violet du profil",
    descriptionEn: "Purple profile frame",
  },
  {
    id: "nova",
    name: "Nova solaire",
    nameEn: "Solar nova",
    price: "1500000",
    color: "#ffd174",
    glyph: "✷",
    slot: "avatar",
    description: "Cadre solaire du profil",
    descriptionEn: "Solar profile frame",
  },
  {
    id: "ice",
    name: "Glace azur",
    nameEn: "Azure ice",
    price: "500000",
    color: "#63e8ff",
    glyph: "❄",
    slot: "avatar",
    description: "Cadre de glace",
    descriptionEn: "Ice frame",
  },
  {
    id: "pulse",
    name: "Pulse verte",
    nameEn: "Green pulse",
    price: "700000",
    color: "#62f1ae",
    glyph: "✦",
    slot: "avatar",
    description: "Cadre émeraude",
    descriptionEn: "Emerald frame",
  },
  {
    id: "board-aurora",
    name: "Chambre boréale",
    nameEn: "Aurora chamber",
    price: "1200000",
    color: "#b69cff",
    glyph: "▦",
    slot: "board",
    description: "Interface du plateau violette",
    descriptionEn: "Violet board frame",
  },
  {
    id: "board-solar",
    name: "Verre solaire",
    nameEn: "Solar glass",
    price: "1300000",
    color: "#ffd174",
    glyph: "▦",
    slot: "board",
    description: "Encadrement doré du plateau",
    descriptionEn: "Golden board frame",
  },
  {
    id: "gem-frost",
    name: "Cristaux givrés",
    nameEn: "Frosted crystals",
    price: "1000000",
    color: "#c1eeff",
    glyph: "◆",
    slot: "gem",
    description: "Halo blanc des joyaux",
    descriptionEn: "White gem halo",
  },
  {
    id: "gem-lunar",
    name: "Cristaux lunaires",
    nameEn: "Lunar crystals",
    price: "1600000",
    color: "#bfa4ff",
    glyph: "◆",
    slot: "gem",
    description: "Halo cosmique des joyaux",
    descriptionEn: "Cosmic gem halo",
  },
  {
    id: "effect-stardust",
    name: "Poussière d'étoiles",
    nameEn: "Stardust",
    price: "2000000",
    color: "#ffe1a3",
    glyph: "✷",
    slot: "effect",
    description: "Particules dorées lors des cascades",
    descriptionEn: "Golden cascade particles",
  },
  {
    id: "effect-pulse",
    name: "Onde holographique",
    nameEn: "Holographic pulse",
    price: "1700000",
    color: "#ff77ec",
    glyph: "✷",
    slot: "effect",
    description: "Particules magenta",
    descriptionEn: "Magenta particles",
  },
  {
    id: "button-plasma",
    name: "Commande plasma",
    nameEn: "Plasma control",
    price: "850000",
    color: "#ffc06a",
    glyph: "▶",
    slot: "button",
    description: "Bouton de lancement orange",
    descriptionEn: "Orange turn button",
  },
  {
    id: "button-violet",
    name: "Commande d'obsidienne",
    nameEn: "Obsidian control",
    price: "850000",
    color: "#bfa4ff",
    glyph: "▶",
    slot: "button",
    description: "Bouton de lancement violet",
    descriptionEn: "Violet turn button",
  },
  {
    id: "background-nebula",
    name: "Nébuleuse",
    nameEn: "Nebula",
    price: "1100000",
    color: "#7952c0",
    glyph: "◈",
    slot: "background",
    description: "Teinte galactique violette",
    descriptionEn: "Purple galactic tint",
  },
  {
    id: "background-aqua",
    name: "Océan stellaire",
    nameEn: "Stellar ocean",
    price: "1100000",
    color: "#1e8e91",
    glyph: "◈",
    slot: "background",
    description: "Teinte galactique turquoise",
    descriptionEn: "Teal galactic tint",
  },
];
export type EquippedSlots = Partial<Record<CosmeticSlot, string>>;
export function equippedCosmetic(
  profile: { equipped: string; equippedSlots?: EquippedSlots },
  slot: CosmeticSlot,
): Cosmetic | undefined {
  return cosmetics.find(
    (c) =>
      c.id ===
        (profile.equippedSlots?.[slot] ??
          (slot === "avatar" ? profile.equipped : undefined)) &&
      c.slot === slot,
  );
}
