import React,{useEffect,useState} from 'react';
import {View,Text,ScrollView,TextInput} from '../v43/native';
import {Button,Label,Txt,Panel,styles} from '../v3/ui';
import {usePlayer} from '../stores/player';
import {useTheme} from '../v43/theme';
import {TokenIcon} from './Token';
import {configOf,defaultOffline,publishOffline,validateOffline,type OfflineConfig} from './config';
import type {Profile} from '../core/profile';
import {formatMoney} from '../core/money';
import {fusionFor} from '../v5/fusion';
import {journeysFor,factorLabel} from '../v5/journey';
import {arcadeFor} from '../v42/state';
import {gameTitles} from '../v5/catalog';
type Key=Exclude<keyof OfflineConfig,'version'|'revision'>;
const tabs:{key:Key;label:string;hint:string}[]=[
 {key:'crystal',label:'Crystal Rush',hint:'dimensions, poids en millionièmes, gains baseBps, paliers, bonus, mise, animationMs'},
 {key:'ocean',label:'Ocean Rush',hint:'poids des Scatters, wave.chance en millionièmes, valeurs et poids des multiplicateurs, gains, bonus, durée'},
 {key:'fusion',label:'Crystal Fusion',hint:'base de cristaux, groupes, bonus, mise, animationMs'},
 {key:'fusionFactors',label:'Orbes Fusion',hint:'bps = facteur × 10 000 ; poids en millionièmes, total 1 000 000, ×1 neutre obligatoire'},
 {key:'fusionPhaseMs',label:'Animation Fusion',hint:'durée d’une phase en millisecondes'},
 {key:'plinko16',label:'Plinko 16',hint:'16 probabilités de droite, 17 gains en bps, vitesse, nombre de billes'},
 {key:'plinko12',label:'Plinko 12',hint:'12 probabilités de droite, 13 gains en bps, vitesse, nombre de billes'},
 {key:'flight',label:'Sky Flight',hint:'survivalPpm = probabilité de dépasser ×1 ; periodMs = durée du doublement ; mises en centièmes'},
 {key:'rocket',label:'Rocket Rise',hint:'survivalPpm, periodMs, mises en centièmes'},
 {key:'chicken',label:'Crazy Chicken',hint:'10 probabilités en millionièmes, stepMs, mise ; objectif ×10 ; mode chance ou skill'},
 {key:'wheel',label:'Roue',hint:'8 secteurs, poids total 100, récompenses en centièmes'},
 {key:'arcade',label:'Catalogue & boutique',hint:'packs, prix fictifs en centièmes, couleurs par pack, disponibilité des jeux et cosmétiques'}
];
const json=(x:unknown)=>JSON.stringify(x,null,2);
export function LocalAdmin({profile:p}:{profile:Profile}){
 const {palette}=useTheme(),{admin,busy,update,switchAdmin,applyToPlayer}=usePlayer();
 const [key,setKey]=useState<Key>('crystal'),[draft,setDraft]=useState<OfflineConfig>(()=>configOf(p)),[input,setInput]=useState(()=>json(configOf(p).crystal)),[message,setMessage]=useState(''),[confirm,setConfirm]=useState<'switch'|'publish'|'reset'|null>(null);
 useEffect(()=>{const c=configOf(p);setDraft(c);setInput(json(c[key]));setMessage('');setConfirm(null)},[p.id]);
 const collect=()=>{const c={...draft,[key]:JSON.parse(input)} as OfflineConfig;return validateOffline(c);};
 const select=(k:Key)=>{try{const c=collect();setDraft(c);setKey(k);setInput(json(c[k]));setMessage('');}catch(e){setMessage(String(e));}};
 const resetSection=()=>{const c=defaultOffline();setInput(json(c[key]));setMessage('Valeurs proposées chargées dans le brouillon.');};
 const save=async()=>{try{const c=collect();await update(q=>({profile:publishOffline(q,c),value:null}));const n=configOf(usePlayer.getState().profile!);setDraft(n);setInput(json(n[key]));setMessage('Configuration enregistrée localement. Les manches actives gardent leur configuration.');}catch(e){setMessage(String(e));}};
 const switchMode=async()=>{if(confirm!=='switch'){setConfirm('switch');return;}try{await switchAdmin(!admin);setConfirm(null);}catch(e){setMessage(String(e));}};
 const publish=async()=>{if(confirm!=='publish'){setConfirm('publish');return;}try{const c=collect();await applyToPlayer(c);setConfirm(null);setMessage('Configuration copiée au profil personnel. Solde, cosmétiques et statistiques inchangés.');}catch(e){setMessage(String(e));}};
 const section=tabs.find(x=>x.key===key)!;
 return <ScrollView testID="local-admin" contentContainerStyle={{padding:16,gap:12,paddingBottom:24}}>
 <Text style={styles.h1}>Administration locale</Text><Panel style={{gap:9}}><Label>{admin?'MODE TEST · SÉPARÉ':'PROFIL PERSONNEL'}</Label><View style={{flexDirection:'row',alignItems:'center',gap:5}}><TokenIcon size={28}/><Text style={styles.value}>{admin?'∞':formatMoney(p.balance)}</Text></View><Txt>{admin?'Le portefeuille de test reçoit automatiquement les jetons nécessaires. Vos résultats et achats restent dans ce profil de test.':'Le mode test dispose d’une sauvegarde indépendante. Vos jetons et résultats personnels sont préservés.'}</Txt><Button disabled={busy} onPress={()=>void switchMode()}>{confirm==='switch'?'Confirmer le changement de profil':admin?'Quitter le mode administrateur':'Activer le mode administrateur'}</Button>{confirm==='switch'&&<Button secondary onPress={()=>setConfirm(null)}>Annuler</Button>}<Txt style={styles.small}>Ce mode local n’est pas une authentification sécurisée. Il ne communique avec aucun serveur.</Txt></Panel>
 <Panel style={{gap:9}}><Label>Configuration locale · révision {configOf(p).revision}</Label><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{tabs.map(t=><Button key={t.key} secondary={key!==t.key} onPress={()=>select(t.key)}>{t.label}</Button>)}</View><Text style={styles.h2}>{section.label}</Text><Txt>{section.hint}</Txt><Txt style={styles.small}>Editer le JSON, puis enregistrer. Tous les nombres sont vérifiés avant application. Pour les poids, 1 000 000 = 100 %. Aucun résultat n’est personnalisé.</Txt>
 <TextInput testID="admin-json" accessibilityLabel="Configuration JSON" multiline autoCorrect={false} autoCapitalize="none" style={{minHeight:280,maxHeight:440,borderWidth:1,borderColor:palette.border,borderRadius:10,padding:12,fontFamily:'monospace',fontSize:12,textAlignVertical:'top',color:palette.ink}} value={input} onChangeText={t=>{setInput(t);setConfirm(null)}}/>
 <Button disabled={busy} onPress={()=>void save()}>Valider et enregistrer</Button><Button secondary onPress={resetSection}>Réinitialiser ce brouillon</Button>
 {admin&&<Button secondary disabled={busy} onPress={()=>void publish()}>{confirm==='publish'?'Confirmer l’application au profil personnel':'Appliquer au profil personnel'}</Button>}
 {!!message&&<Txt>{message}</Txt>}</Panel>
 </ScrollView>
}
const max=(xs:string[])=>xs.reduce((a,b)=>BigInt(a)>BigInt(b)?a:b,'0');
export function PersonalRanks({profile:p}:{profile:Profile}){
 const f=fusionFor(p),a=arcadeFor(p),j=journeysFor(p);
 const games=[...(['crystal-rush','abyssal-surge'] as const).map(id=>({id,turns:p.v4!.stats[id].turns,reward:max(p.v4!.records[id].map(r=>r.reward)),record:'×'+p.v4!.stats[id].maxMultiplier,cascades:p.v4!.stats[id].maxCascade})),
 {id:'prism-fusion',turns:f.stats.turns,reward:max(f.records.map(r=>r.reward)),record:'×'+f.stats.maxMultiplier,cascades:f.stats.maxCascade},
 {id:'plinko',turns:a.stats.turns,reward:max(a.records.map(r=>r.reward)),record:'×'+a.stats.maxBps/10000,cascades:undefined},
 ...(['sky-flight','rocket-rise','chicken-wheel'] as const).map(id=>({id,turns:j.stats[id].turns,reward:max(j.records[id].map(r=>r.reward)),record:factorLabel(BigInt(max(j.records[id].map(r=>r.factor)))),cascades:undefined})),
 {id:'wheel',turns:p.v4!.wheel.length,reward:max(p.v4!.wheel.map(r=>r.reward)),record:'—',cascades:undefined}];
 return <ScrollView testID="personal-ranks" contentContainerStyle={{padding:16,gap:10}}><Text style={styles.h1}>Records personnels</Text><Txt>Uniquement vos parties enregistrées sur ce profil. Aucun classement mondial.</Txt>{games.map(g=><Panel key={g.id} style={{gap:6}}><Text style={styles.h2}>{gameTitles[g.id as keyof typeof gameTitles]??'Roue quotidienne'}</Text><Label>{g.turns} manches</Label><View style={{flexDirection:'row',alignItems:'center',gap:5}}><TokenIcon size={19}/><Txt>Plus grand gain des 50 dernières manches : {formatMoney(g.reward)}</Txt></View><Txt>Multiplicateur record : {g.record}</Txt>{g.cascades!==undefined&&<Txt>Record de cascades : {g.cascades}</Txt>}</Panel>)}</ScrollView>
}
