import {expansionIds,defaultExpansion,expansionBet,runExpansion,type ExpansionId} from "../_shared/v43/games.ts";
import {defaultArcade,validateArcade,upgradeArcade,packIds,type ArcadeConfig} from "../_shared/v42/config.ts";
import {dropPlinko} from "../_shared/v42/plinko.ts";
import {machines,gameIds,validateConfig,type GameConfig,type MachineId} from "../_shared/v4/config.ts";
import {spinV4,blankPositions} from "../_shared/v4/engine.ts";
const url=Deno.env.get("SUPABASE_URL")!,key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const allowedOrigins=new Set((Deno.env.get("PRISM_ADMIN_ORIGIN")??"https://foodjubi.github.io,http://localhost:8080,http://127.0.0.1:8080").split(",").map(x=>x.trim()).filter(x=>x&&x!=="*"));
const headers={"Content-Type":"application/json","Vary":"Origin","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fail=(msg:string,status=400):never=>{throw Object.assign(Error(msg),{status})};
const uuid=(s:unknown):s is string=>typeof s==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const amount=(s:unknown):s is string=>typeof s==="string"&&/^\d{1,100}$/.test(s);
const enc=encodeURIComponent;
async function rest(path:string,method="GET",body?:unknown,prefer?:string){
 const h:Record<string,string>={apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"};if(prefer)h.Prefer=prefer;
 const r=await fetch(url+"/rest/v1/"+path,{method,headers:h,body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok){const e=await r.json().catch(()=>({}));fail(e.code==="23505"?"Opération déjà enregistrée":e.message??"Erreur de stockage",r.status===409?409:400)}
 if(r.status===204)return null;return r.json();
}
const rpc=(name:string,body:unknown)=>rest("rpc/"+name,"POST",body);
const row=async(table:string,query:string)=>{const a=await rest(table+"?"+query+"&limit=1");return a?.[0]??null;};
const random={next(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}};
const idOf=(x:unknown):MachineId=>{if(!gameIds.includes(x as MachineId))fail("Machine inconnue");return x as MachineId;};
async function config(id:MachineId):Promise<GameConfig>{
 const a=await row("prism_active","machine=eq."+enc(id)+"&select=version");
 if(!a)return machines[id];
 const c=await row("prism_configs","machine=eq."+enc(id)+"&version=eq."+enc(a.version)+"&select=config");
 return validateConfig(c.config);
}
async function arcadeConfig():Promise<ArcadeConfig>{
 const a=await row("prism_active","machine=eq.arcade-v42&select=version");if(!a)return defaultArcade;
 const c=await row("prism_configs","machine=eq.arcade-v42&version=eq."+enc(a.version)+"&select=config");return upgradeArcade(c.config);
}
function payloadOf(token:string){try{return JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));}catch{return {};}}
async function identify(req:Request){
 const token=req.headers.get("authorization")?.replace(/^Bearer\s+/i,"");if(!token)fail("Authentification requise",401);
 const r=await fetch(url+"/auth/v1/user",{headers:{apikey:key,Authorization:"Bearer "+token}});
 if(!r.ok)fail("Session invalide ou expirée",401);
 const user=await r.json();if(!uuid(user.id))fail("Utilisateur invalide",401);
 // getUser above authenticates this JWT with Supabase. Claims only used after that check.
 const claims=payloadOf(token!);
 const uid=user.id as string;
 await rest("prism_profiles?on_conflict=id","POST",{id:uid},"resolution=ignore-duplicates,return=minimal");
 await rest("prism_wallets?on_conflict=player","POST",{player:uid},"resolution=ignore-duplicates,return=minimal");
 const role=await row("prism_roles","player=eq."+enc(uid)+"&select=role,permissions");
 return {uid,user,claims,role:role?.role??"player",permissions:role?.permissions??[]};
}
type Auth=Awaited<ReturnType<typeof identify>>;
function admin(a:Auth,permission:string){
 if(a.claims.aal!=="aal2"||!(a.role==="owner"||a.role==="admin"&&a.permissions.includes(permission)))fail("Permission ou MFA insuffisante",403);
 if(a.role==="owner"&&a.user.app_metadata?.provider!=="google"&&!(a.user.identities??[]).some((i:{provider:string})=>i.provider==="google"))fail("Owner : compte Google requis",403);
}
async function account(a:Auth){
 const p=await row("prism_profiles","id=eq."+a.uid+"&select=nickname,is_public");
 const w=await row("prism_wallets","player=eq."+a.uid+"&select=balance");
 return {id:a.uid,nickname:p.nickname,public:p.is_public,role:a.role,permissions:a.permissions,aal:a.claims.aal??"aal1",balance:w.balance};
}
function seeded(seed:number){let x=seed>>>0;return{next(){x=(x+0x6d2b79f5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}};}
function validateSimulation(c:GameConfig){
 // Bounded publication gate; full 100k-turn simulations are a separate required operator check.
 const rng=seeded(91201);let freeAward=0;for(let i=0;i<1000;i++){const r=spinV4(c,10000n,rng,{trace:false,free:true,guard:250});freeAward+=r.freeAwarded;}
 if(freeAward/1000>.7)fail("Redéclenchement potentiellement instable. Corrigez la configuration.");
}
async function handle(req:Request){
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  if(!url||!key)fail("Service non configuré",503);
  const a=await identify(req),{uid}=a;
  const raw=await req.text();if(raw.length>4_000_000)fail("Requête trop volumineuse",413);
  const {action,payload:p={}}=JSON.parse(raw);
  if(action==="account")return json(await account(a));
  if(action==="configs")return json(await Promise.all(gameIds.map(config)));
  if(action==="arcadeConfig"){const c=await arcadeConfig();if(p.client==="v43")return json(c);const {expansion,cosmeticPrices,...legacy}=c;return json({...legacy,catalog:legacy.catalog.filter(x=>!expansionIds.includes(x.id as ExpansionId)),packs:legacy.packs.map(x=>x.id==="ocean"?{...x,content:x.content.filter(k=>!k.startsWith("plinko"))}:x)});}

  if(action==="testExpansion"){
   admin(a,"config");const c=upgradeArcade(validateArcade(p.config)).expansion!,turns=p.turns??1000,seed=p.seed??42;if(!Number.isSafeInteger(turns)||turns<1||turns>1000||!Number.isSafeInteger(seed))fail("Simulation limitée à 1 000 manches serveur");const data=[];for(const id of expansionIds){const rng=seeded(seed),stake=BigInt(expansionBet(c,id).min);let sum=0n,positive=0;for(let i=0;i<turns;i++){const r=runExpansion(c,id,stake,rng);sum+=BigInt(r.reward);if(BigInt(r.net)>0n)positive++;}data.push({id,turns,seed,gross:String(sum),staked:String(stake*BigInt(turns)),positive});}return json(data);
  }
  if(action==="publishArcade"){
   admin(a,"config");const draft=validateArcade(p.config),active=await arcadeConfig();const c=draft.expansion?draft:validateArcade({...draft,expansion:active.expansion,cosmeticPrices:active.cosmeticPrices,catalog:[...draft.catalog,...active.catalog.filter(x=>expansionIds.includes(x.id as ExpansionId))],packs:draft.packs.map(x=>x.id==="ocean"?{...x,content:[...new Set([...x.content,...(active.packs.find(p=>p.id==="ocean")?.content.filter(k=>k.startsWith("plinko"))??[])])]}:x)}),published={...c,version:new Date().toISOString().replace(/[:.]/g,"-")+"-"+crypto.randomUUID().slice(0,8)};
   await rpc("prism_publish",{p_actor:uid,p_machine:"arcade-v42",p_version:published.version,p_config:published});return json(published);
  }
  if(action==="arcadeVersions"){admin(a,"config");return json(await rest("prism_configs?machine=eq.arcade-v42&select=version,config&order=published_at.desc&limit=100"));}
  if(action==="syncPacks"){
   if(!Array.isArray(p.owned)||p.owned.some((x:unknown)=>!packIds.includes(x as never))||p.equipped!==null&&!p.owned.includes(p.equipped)||!Number.isSafeInteger(p.updatedAt)||p.updatedAt<0)fail("Packs invalides");
   return json(await rpc("prism_merge_packs",{p_player:uid,p_owned:[...new Set(p.owned)],p_equipped:p.equipped,p_updated:Math.min(p.updatedAt,Date.now())}));
  }
  if(action==="plinkoSpin"){
   if(!uuid(p.id)||!amount(p.stake))fail("Identifiant ou mise invalide");
   const q=await row("prism_spins","player=eq."+uid+"&id=eq."+p.id+"&select=reply,machine");
   if(q){if(q.machine!=="plinko"||!q.reply)fail("Tour déjà enregistré",409);return json({...q.reply,account:await account(a)});}
   const aconf=await arcadeConfig();if(p.version!==undefined&&p.version!==aconf.version)fail("Configuration modifiée. Rechargez Plinko.",409);const c=aconf.plinko,stake=BigInt(p.stake),w=await row("prism_wallets","player=eq."+uid+"&select=balance,revision");
   if(!aconf.catalog.find(x=>x.id==="plinko")?.available||stake<BigInt(c.bet.min)||stake>BigInt(c.bet.max)||(a.role!=="owner"&&stake>BigInt(w.balance)))fail("Mise ou disponibilité invalide");
   const r=dropPlinko(c,stake,random),record={...r,id:p.id,at:Date.now(),machine:"plinko",version:aconf.version,config:c,debit:String(stake),credited:r.reward,cascadeCount:0,groups:[],maxMultiplier:String(r.multiplierBps/10000)};
   const out=await rpc("prism_commit_spin",{p_player:uid,p_id:p.id,p_machine:"plinko",p_version:aconf.version,p_revision:w.revision,p_stake:String(stake),p_debit:String(stake),p_credit:r.reward,p_record:record,p_result:{...r,appearances:{[c.rows+":"+r.slot]:1},positions:[]},p_next_bonus:null});
   return json({...out,account:await account(a)});
  }
  if(action==="expansionSpin"){
   if(!uuid(p.id)||!amount(p.stake)||!expansionIds.includes(p.machine))fail("Identifiant, jeu ou mise invalide");const id=p.machine as ExpansionId;
   const prior=await row("prism_spins","player=eq."+uid+"&id=eq."+p.id+"&select=reply,machine");if(prior){if(prior.machine!==id||!prior.reply)fail("Tour déjà enregistré",409);return json({...prior.reply,account:await account(a)});}
   const ac=await arcadeConfig(),c=ac.expansion??defaultExpansion,b=expansionBet(c,id),stake=BigInt(p.stake),w=await row("prism_wallets","player=eq."+uid+"&select=balance,revision");
   if(p.version!==ac.version)fail("Configuration modifiée. Rechargez le jeu.",409);if(!ac.catalog.find(x=>x.id===id)?.available||stake<BigInt(b.min)||stake>BigInt(b.max)||a.role!=="owner"&&stake>BigInt(w.balance))fail("Mise ou disponibilité invalide");
   const r=runExpansion(c,id,stake,random),record={id:p.id,at:Date.now(),machine:id,version:ac.version,stake:r.stake,debit:r.stake,reward:r.reward,credited:r.reward,net:r.net,multiplierBps:r.multiplierBps,maxMultiplier:String(r.multiplierBps/10000),kind:r.kind,config:c,cascadeCount:r.kind==="fusion"?r.crystals.cascadeCount:0,groups:r.kind==="fusion"?r.crystals.groups.map(g=>({symbol:g.symbol,size:g.cells.length,reward:g.base})):[],scatters:r.kind==="fusion"?r.crystals.scatters:0,...(r.kind==="fusion"?{base:r.base,factors:r.factors}:{passed:r.passed,attempts:r.attempts,success:r.success})};
   const result={...r,appearances:r.kind==="fusion"?r.crystals.appearances:{["steps:"+r.passed]:1},positions:[]};
   const out=await rpc("prism_commit_spin",{p_player:uid,p_id:p.id,p_machine:id,p_version:ac.version,p_revision:w.revision,p_stake:r.stake,p_debit:r.stake,p_credit:r.reward,p_record:record,p_result:result,p_next_bonus:null});return json({...out,account:await account(a)});
  }
  if(action==="profile"){
   const name=String(p.nickname??"").trim();if(name.length<1||name.length>24||typeof p.public!=="boolean")fail("Profil invalide");
   const old=await row("prism_profiles","id=eq."+uid);
   if(name!==old.nickname&&old.nickname_at&&Date.now()-Date.parse(old.nickname_at)<30*86400000)fail("Pseudo modifiable tous les 30 jours");
   await rest("prism_profiles?id=eq."+uid,"PATCH",{nickname:name,is_public:p.public,...(name!==old.nickname?{nickname_at:new Date().toISOString()}:{})},"return=minimal");return json(await account(a));
  }
  if(action==="sync"){
   if(!uuid(p.device)||!Number.isSafeInteger(p.revision)||p.revision<0||!p.snapshot||p.snapshot.id!==p.device||p.snapshot.v4?.schema!==4)fail("Sauvegarde personnelle invalide");
   // Untrusted personal snapshots are never used for wallet or ranking.
   const saved=await rpc("prism_save",{p_player:uid,p_device:p.device,p_revision:p.revision,p_snapshot:p.snapshot});return json({saved});
  }
  if(action==="saves")return json(await rest("prism_saves?player=eq."+uid+"&select=device,revision,updated_at,snapshot&order=updated_at.desc&limit=10"));
  if(action==="spin"){
   if(!uuid(p.id)||!amount(p.stake))fail("Identifiant ou mise invalide");
   const id=idOf(p.machine);
   const previous=await row("prism_spins","player=eq."+uid+"&id=eq."+p.id+"&select=reply");
   if(previous){if(!previous.reply)fail("Tour déjà réglé, replay expiré",409);return json({...previous.reply,account:await account(a)});}
   const w=await row("prism_wallets","player=eq."+uid+"&select=balance,revision");
   const b=(await row("prism_bonuses","player=eq."+uid+"&machine=eq."+id+"&select=state"))?.state,free=!!b;
   const c:GameConfig=free?validateConfig(b.config):await config(id),stake=BigInt(free?b.stake:p.stake);
   if(!free&&!(await arcadeConfig()).catalog.find(x=>x.id===id)?.available)fail("Machine temporairement indisponible");
   if(!free&&(stake<BigInt(c.bet.min)||stake>BigInt(c.bet.max)||(a.role!=="owner"&&stake>BigInt(w.balance))))fail("Mise ou solde compétitif invalide");
   const r=spinV4(c,stake,random,{free,positions:b?.positions,carry:b?.carry});
   let next=null,credit=0n;
   if(!free){credit=BigInt(r.reward);if(r.freeAwarded)next={id:p.id,remaining:r.freeAwarded,stake:String(stake),pending:"0",positions:blankPositions(c),carry:"0",config:c};}
   else{const remaining=b.remaining-1+r.freeAwarded,pending=BigInt(b.pending)+BigInt(r.reward);if(remaining)next={...b,remaining,pending:String(pending),positions:r.positions,carry:r.carry};else credit=pending;}
   const record={id:p.id,at:Date.now(),machine:id,version:c.version,stake:String(stake),debit:free?"0":String(stake),reward:r.reward,credited:String(credit),free,award:r.freeAwarded,scatters:r.scatters,cascadeCount:r.cascadeCount,groups:r.groups.map(g=>({symbol:g.symbol,size:g.cells.length,multiplier:g.multiplier,reward:g.reward})),maxMultiplier:r.maxMultiplier,wave:r.wave,carry:r.carry,multiplier:r.multiplier,finalGrid:r.finalGrid,positions:r.positions};
   const out=await rpc("prism_commit_spin",{p_player:uid,p_id:p.id,p_machine:id,p_version:c.version,p_revision:w.revision,p_stake:String(stake),p_debit:free?"0":String(stake),p_credit:String(credit),p_record:record,p_result:r,p_next_bonus:next});
   return json({...out,account:await account(a)});
  }
  if(action==="onlineState"){
   const bonuses=await rest("prism_bonuses?player=eq."+uid+"&select=machine,state"),spins=await rest("prism_spins?player=eq."+uid+"&select=record&order=created_at.desc&limit=100");
   return json({account:await account(a),bonuses,spins});
  }
  if(action==="ranking"){
   const id=p.machine==="plinko"||expansionIds.includes(p.machine)?p.machine:idOf(p.machine),c=id==="plinko"||expansionIds.includes(id)?await arcadeConfig():await config(id),d=new Date(),start=p.period==="day"?new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())):p.period==="season"?new Date(Date.UTC(d.getUTCFullYear(),Math.floor(d.getUTCMonth()/3)*3,1)):new Date(0);
   if(!["cascade","group","multiplier","achievement","collection"].includes(p.metric)||!["day","season","all"].includes(p.period))fail("Filtre invalide");
   return json(await rpc("prism_ranking",{p_player:uid,p_machine:id,p_version:c.version,p_since:start.toISOString(),p_metric:p.metric,p_friends:!!p.friends}));
  }
  if(action==="friend"){
   if(!uuid(p.id)||p.id===uid)fail("UUID ami invalide");
   const target=await row("prism_profiles","id=eq."+p.id);if(!target)fail("Joueur inconnu");
   await rest("prism_friends","POST",{sender:uid,recipient:p.id,status:"pending"},"return=minimal");return json({ok:true});
  }
  if(action==="acceptFriend"){
   if(!uuid(p.id))fail("UUID invalide");
   await rest("prism_friends?sender=eq."+p.id+"&recipient=eq."+uid+"&status=eq.pending","PATCH",{status:"accepted"},"return=minimal");return json({ok:true});
  }
  if(action==="friends"){
   const rows=await rest("prism_friends?or=(sender.eq."+uid+",recipient.eq."+uid+")&limit=100");
   return json(await Promise.all(rows.map(async(f:{sender:string;recipient:string;status:string})=>{const id=f.sender===uid?f.recipient:f.sender,pr=await row("prism_profiles","id=eq."+id+"&select=nickname");return{id,nickname:pr?.nickname??"Joueur",status:f.status,incoming:f.recipient===uid};})));
  }
  if(action==="wheel"){
   if(!uuid(p.id))fail("UUID invalide");
   const sectors=[["w1",35,"500000"],["w2",24,"750000"],["w3",18,"1000000"],["w4",10,"1500000"],["w5",6,"2500000"],["w6",4,"5000000"],["w7",2,"10000000"],["w8",1,"0"]] as const;let rv=random.next()*100,sector:typeof sectors[number]=sectors[7];for(const s of sectors){rv-=s[1];if(rv<0){sector=s;break;}}
   return json(await rpc("prism_claim_wheel",{p_player:uid,p_id:p.id,p_sector:sector[0],p_reward:sector[2],p_cosmetic:sector[0]==="w8"?"aura":null}));
  }
  if(action==="publish"){
   admin(a,"config");const c=validateConfig(p.config);validateSimulation(c);
   const published={...c,version:new Date().toISOString().replace(/[:.]/g,"-")+"-"+crypto.randomUUID().slice(0,8)};
   await rpc("prism_publish",{p_actor:uid,p_machine:c.id,p_version:published.version,p_config:published});return json(published);
  }
  if(action==="versions"){admin(a,"config");const id=idOf(p.machine);return json(await rest("prism_configs?machine=eq."+id+"&select=version,config&order=published_at.desc&limit=100"));}
  if(action==="dashboard"){
   admin(a,"dashboard");const health=await rpc("prism_health",{}),versions=await Promise.all(gameIds.map(config)),logs=await rest("prism_admin_audit?select=id,action,target,created_at&order=created_at.desc&limit=10");
   return json({status:"ok",health,versions:versions.map(c=>({id:c.id,version:c.version})),logs});
  }
  if(action==="players"){admin(a,"profiles");return json(await rest("prism_profiles?select=id,nickname,is_public,created_at&order=created_at.desc&limit=100"));}
  if(action==="grant"){admin(a,"credits");if(!uuid(p.target)||!uuid(p.id)||typeof p.amount!=="string"||! /^-?\d{1,100}$/.test(p.amount))fail("Montant/UUID invalide");return json({balance:await rpc("prism_admin_grant",{p_actor:uid,p_target:p.target,p_id:p.id,p_amount:p.amount})});}
  if(action==="delete"){
   if(a.role!=="player")admin(a,"delete");
   if(!p.confirm||Date.now()/1000-Number(a.claims.iat??0)>300)fail("Reconnectez-vous immédiatement avant de confirmer la suppression",403);
   const r=await fetch(url+"/auth/v1/admin/users/"+uid,{method:"DELETE",headers:{apikey:key,Authorization:"Bearer "+key}});if(!r.ok)fail("Suppression impossible");return json({deleted:true});
  }
  return fail("Action inconnue",404);
 }catch(e){const err=e as Error&{status?:number};return json({error:err.status?err.message:"Erreur technique, aucun résultat compétitif partiel"},err.status??500)}
}
Deno.serve(async(req)=>{const origin=req.headers.get("Origin");if(origin&&!allowedOrigins.has(origin))return json({error:"Origine non autorisée"},403);const response=await handle(req);if(origin)response.headers.set("Access-Control-Allow-Origin",origin);return response;});
