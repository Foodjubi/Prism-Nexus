import {create} from "zustand";
import {Platform} from "react-native";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import type {Profile} from "../core/profile.ts";
import type {GameConfig,MachineId} from "./config.ts";
import type {SpinResult} from "./engine.ts";
import type {Record4} from "./state.ts";
export interface Endpoint {url:string;key:string}
export interface Session {access_token:string;refresh_token:string;expires_at?:number;user?:{id:string;email?:string}}
type Account={id:string;nickname:string;public:boolean;role:"player"|"admin"|"owner";aal:string;balance:string;permissions:string[]};
interface OnlineState {endpoint:Endpoint|null;session:Session|null;account:Account|null;error:string;connected:boolean;setEndpoint:(e:Endpoint|null)=>void;setSession:(s:Session|null)=>void;refresh:()=>Promise<void>;}
function initialEndpoint():Endpoint|null{
 const url=process.env.EXPO_PUBLIC_SUPABASE_URL,key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;return url&&key?{url,key}:null;
}
export function normalizeEndpoint(url:string,key:string):Endpoint{
 const u=new URL(url.trim());if(u.protocol!=="https:"||!u.hostname.endsWith(".supabase.co")||u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw Error("URL HTTPS du projet Supabase attendue");
 // Publishable key or legacy public JWT only. A service role key must never be embedded.
 const k=key.trim();if(k.startsWith("sb_secret_"))throw Error("Clé secrète interdite");
 if(!k.startsWith("sb_publishable_")){try{const payload=JSON.parse(globalThis.atob(k.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));if(payload.role!=="anon")throw Error("role");}catch{throw Error("Clé publique anon ou publishable requise");}}
 return {url:u.origin,key:k};
}
export const useOnline=create<OnlineState>((set,get)=>({endpoint:initialEndpoint(),session:null,account:null,error:"",connected:false,setEndpoint(e){set({endpoint:e,session:null,account:null,connected:false,error:""})},setSession(s){set({session:s,account:null,connected:false})},async refresh(){try{const account=await api<Account>("account",{});set({account,connected:true,error:""})}catch(e){set({connected:false,error:String(e)});throw e}}}));
async function request(path:string,body?:unknown,auth=true,method="POST"){
 const {endpoint,session}=useOnline.getState();if(!endpoint)throw Error("Serveur Supabase non configuré");
 const headers:Record<string,string>={apikey:endpoint.key,"Content-Type":"application/json"};
 if(auth&&session)headers.Authorization="Bearer "+session.access_token;
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
 try{const response=await fetch(endpoint.url+path,{method,headers,body:method==="GET"?undefined:JSON.stringify(body??{}),signal:ctrl.signal});const data=await response.json();if(!response.ok)throw Error(data.error_description??data.message??data.msg??data.error??("HTTP "+response.status));return data;}finally{clearTimeout(timer)}
}
export async function api<T>(action:string,payload:unknown):Promise<T>{
 const s=useOnline.getState().session;
 if(s?.expires_at&&s.expires_at<Date.now()/1000+30&&s.refresh_token){const data=await request("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.refresh_token},false);useOnline.getState().setSession(data);}
 return request("/functions/v1/prism-api",{action,payload});
}
export async function loginEmail(email:string,password:string,signup=false){
 const data=await request(signup?"/auth/v1/signup":"/auth/v1/token?grant_type=password",{email,password},false);
 if(data.access_token){useOnline.getState().setSession(data);await useOnline.getState().refresh();return "Connecté";}
 return "Confirmez votre adresse e-mail, puis connectez-vous.";
}
let verifier="",exchanging=false;
const base64url=(v:string)=>v.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
export async function loginGoogle(){
 const e=useOnline.getState().endpoint;if(!e)throw Error("Configurez Supabase.");
 verifier=Array.from(Crypto.getRandomBytes(40),v=>v.toString(16).padStart(2,"0")).join("");
 const challenge=base64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,verifier,{encoding:Crypto.CryptoEncoding.BASE64}));
 const redirect=Platform.OS==="web"&&typeof location!=="undefined"?location.origin+"/":Linking.createURL("auth",{scheme:"prismnexus"});
 // PKCE verifier remains in memory native; on web, sessionStorage is scoped to the current tab.
 if(Platform.OS==="web"&&typeof sessionStorage!=="undefined"){sessionStorage.setItem("prism-pkce",verifier);sessionStorage.setItem("prism-endpoint",JSON.stringify(e));}
 const authUrl=e.url+"/auth/v1/authorize?provider=google&redirect_to="+encodeURIComponent(redirect)+"&code_challenge="+encodeURIComponent(challenge)+"&code_challenge_method=s256";if(Platform.OS==="web"&&typeof location!=="undefined")location.assign(authUrl);else await Linking.openURL(authUrl);
}
export async function handleOAuth(url:string){
 const u=new URL(url),code=u.searchParams.get("code");if(!code||exchanging)return false;exchanging=true;try{
 const current=useOnline.getState();if(Platform.OS==="web"&&typeof sessionStorage!=="undefined"){verifier=verifier||sessionStorage.getItem("prism-pkce")||"";if(!current.endpoint){const raw=sessionStorage.getItem("prism-endpoint");if(raw){const e=JSON.parse(raw);current.setEndpoint(normalizeEndpoint(e.url,e.key));}}}
 if(!verifier)throw Error("Session OAuth expirée, recommencez");
 const s=await request("/auth/v1/token?grant_type=pkce",{auth_code:code,code_verifier:verifier},false);verifier="";
 if(Platform.OS==="web"&&typeof sessionStorage!=="undefined"){sessionStorage.removeItem("prism-pkce");sessionStorage.removeItem("prism-endpoint");history.replaceState(null,"",location.pathname);}
 useOnline.getState().setSession(s);await useOnline.getState().refresh();return true;}finally{exchanging=false;}
}
export async function logout(){try{await request("/auth/v1/logout")}finally{useOnline.getState().setSession(null)}}
export async function existingMfa(){return request("/auth/v1/factors",undefined,true,"GET");}
export async function enrollMfa(){return request("/auth/v1/factors",{factor_type:"totp",friendly_name:"Prism Nexus"});}
export async function verifyMfa(factor:string,code:string){const c=await request("/auth/v1/factors/"+encodeURIComponent(factor)+"/challenge",{});const s=await request("/auth/v1/factors/"+encodeURIComponent(factor)+"/verify",{challenge_id:c.id,code});useOnline.getState().setSession(s);await useOnline.getState().refresh();}
export async function syncPersonal(p:Profile){if(!useOnline.getState().session)return;await api("sync",{device:p.id,revision:p.v4?.profileRevision??0,snapshot:p});}
export async function fetchConfigs(){return api<GameConfig[]>("configs",{});}
export async function verifiedSpin(machine:MachineId,stake:string,id:string){return api<{record:Record4;result:SpinResult;account:Account;remaining:number;pending:string;stake:string;positions:string[][];carry:string}>("spin",{machine,stake,id});}
