/// <reference path="../backend/deno-shim.d.ts" />
import {test} from "node:test";
import assert from "node:assert/strict";
import {defaultArcade} from "../src/v42/config.ts";
import {crystal} from "../src/v4/config.ts";
const uid="a1000000-0000-4000-8000-000000000001",spinId="a2000000-0000-4000-8000-000000000002";
let handle:(r:Request)=>Response|Promise<Response>,role="player",aal="aal1",provider="google",verifyAuth=true,stored:unknown=null,balance="1000000",revision=0;
const calls:{path:string;body:any}[]=[];
const respond=(v:unknown,status=200)=>new Response(status===204?null:JSON.stringify(v),{status,headers:{"Content-Type":"application/json"}});
(globalThis as unknown as {Deno:unknown}).Deno={env:{get:(k:string)=>k==="SUPABASE_URL"?"https://mock.invalid":k==="SUPABASE_SERVICE_ROLE_KEY"?"test-only-mock-key":undefined},serve:(fn:typeof handle)=>{handle=fn}};
globalThis.fetch=async(input,init)=>{
 const path=new URL(String(input)).pathname,query=new URL(String(input)).search,body=init?.body?JSON.parse(String(init.body)):null;calls.push({path,body});
 if(path==="/auth/v1/user")return verifyAuth?respond({id:uid,app_metadata:{provider},identities:[{provider}]}):respond({},401);
 if(path.endsWith("/prism_profiles"))return init?.method==="POST"?respond(null,204):respond([{nickname:"Test",is_public:false}]);
 if(path.endsWith("/prism_wallets"))return init?.method==="POST"?respond(null,204):respond([{balance,revision}]);
 if(path.endsWith("/prism_roles"))return respond(role==="player"?[]:[{role,permissions:["config"]}]);
 if(path.endsWith("/prism_active"))return respond([]);
 if(path.endsWith("/prism_bonuses"))return respond([]);
 if(path.endsWith("/prism_spins"))return respond(stored&&query.includes("id=eq.")?[{reply:stored,machine:(stored as any)?.record?.machine}]:[]);
 if(path.endsWith("/prism_commit_spin")){
  assert.equal(body.p_player,uid);assert.equal(body.p_id,spinId);assert.equal(body.p_debit,"1000");assert.notEqual(body.p_credit,"9999999999999999");
  balance=String(BigInt(balance)-BigInt(body.p_debit)+BigInt(body.p_credit));revision++;
  stored={record:{...body.p_record,balance},result:body.p_result,balance,remaining:0,pending:"0",stake:"1000",positions:body.p_result.positions,carry:"0"};
  return respond(stored);
 }
 if(path.endsWith("/prism_publish"))return respond(null);
 if(path.endsWith("/prism_save"))return respond(true);
 if(path.endsWith("/prism_merge_packs"))return respond({owned:body.p_owned,equipped:body.p_equipped,updatedAt:body.p_updated});
 return respond({message:"Unhandled mock path "+path},400);
};
await import("../backend/supabase/functions/prism-api/index.ts");
function token(){return "mock."+Buffer.from(JSON.stringify({aal,iat:Math.floor(Date.now()/1000)})).toString("base64url")+".mock"}
const request=(action:string,payload:unknown={},authenticated=true)=>handle(new Request("https://mock.invalid/functions/v1/prism-api",{method:"POST",headers:authenticated?{Authorization:"Bearer "+token()}:{} ,body:JSON.stringify({action,payload})}));
test("Edge API rejects missing or rejected authentication before DB writes",async()=>{
 calls.length=0;assert.equal((await request("account",{},false)).status,401);assert.equal(calls.length,0);
 verifyAuth=false;assert.equal((await request("account")).status,401);assert.equal(calls.filter(c=>c.path.includes("/rest/")).length,0);verifyAuth=true;
});
test("Edge API rejects forged client role, MFA-less owner, and owner without Google",async()=>{
 role="player";aal="aal2";assert.equal((await request("publish",{role:"owner",config:crystal})).status,403);
 role="owner";aal="aal1";assert.equal((await request("publish",{config:crystal})).status,403);
 aal="aal2";provider="email";assert.equal((await request("publish",{config:crystal})).status,403);
 provider="google";const invalid={...crystal,symbols:crystal.symbols.map((s,i)=>i===0?{...s,weight:s.weight+1}:s)};
 assert.notEqual((await request("publish",{config:invalid})).status,200);
 const ok=await request("publish",{config:crystal});assert.equal(ok.status,200);assert(calls.some(c=>c.path.endsWith("/prism_publish")));
 role="player";aal="aal1";
});
test("Edge verified spin ignores client score, checks stake, uses idempotent stored response",async()=>{
 stored=null;balance="1000000";revision=0;calls.length=0;
 assert.equal((await request("spin",{machine:"crystal-rush",stake:"0",id:spinId})).status,400);
 const one=await request("spin",{machine:"crystal-rush",stake:"1000",id:spinId,result:{reward:"9999999999999999"},credit:"9999999999999999"});assert.equal(one.status,200);
 const a=await one.json();assert.equal(a.record.debit,"1000");assert.notEqual(a.record.reward,"9999999999999999");
 const two=await request("spin",{machine:"crystal-rush",stake:"1000",id:spinId});assert.equal(two.status,200);
 assert.equal((await two.json()).record.id,a.record.id);assert.equal(calls.filter(c=>c.path.endsWith("/prism_commit_spin")).length,1);
});
test("Edge personal snapshot not used as verified credit",async()=>{
 calls.length=0;const r=await request("sync",{device:uid,revision:1,snapshot:{id:uid,balance:"999999999999999999",v4:{schema:4}}});assert.equal(r.status,200);
 assert(calls.some(c=>c.path.endsWith("/prism_save")));assert(!calls.some(c=>c.path.endsWith("/prism_commit_spin")||c.path.endsWith("/prism_admin_grant")));
});

test("Plinko server accepts only authoritative result and replay",async()=>{
 stored=null;balance="1000000";revision=0;calls.length=0;const r=await request("plinkoSpin",{id:spinId,stake:"1000",reward:"9999999999999999",directions:Array(16).fill(0)});assert.equal(r.status,200);const a=await r.json();assert.equal(a.record.directions.length,16);assert.equal(a.record.slot,a.record.directions.reduce((s:number,d:number)=>s+d,0));assert.notEqual(a.record.reward,"9999999999999999");const again=await request("plinkoSpin",{id:spinId,stake:"1000"});assert.equal(again.status,200);assert.equal(calls.filter(x=>x.path.endsWith("/prism_commit_spin")).length,1)
});
test("V4.2 admin configuration needs MFA and pack sync does not touch wallet",async()=>{
 role="player";aal="aal2";assert.equal((await request("publishArcade",{config:defaultArcade})).status,403);role="owner";assert.equal((await request("publishArcade",{config:defaultArcade})).status,200);role="player";aal="aal1";calls.length=0;assert.equal((await request("syncPacks",{owned:["volcanic"],equipped:"snow",updatedAt:0})).status,400);const sync=await request("syncPacks",{owned:["snow"],equipped:"snow",updatedAt:1});assert.equal(sync.status,200);assert.deepEqual((await sync.json()).owned,["snow"]);assert(!calls.some(x=>x.path.endsWith("/prism_commit_spin")));
});
test("V4.3 authoritative expansion rejects client reward and config version, settles once",async()=>{stored=null;balance="1000000";revision=0;calls.length=0;const payload={machine:"sky-flight",id:spinId,stake:"1000",version:defaultArcade.version,reward:"9999999999999999",attempts:[true,true,true,true,true]};assert.equal((await request("expansionSpin",{...payload,version:"obsolete"})).status,409);const res=await request("expansionSpin",payload);assert.equal(res.status,200);const a=await res.json();assert(["0","2000"].includes(a.record.reward));assert.equal(a.record.reward,a.result.reward);assert.equal((await request("expansionSpin",payload)).status,200);assert.equal(calls.filter(x=>x.path.endsWith("/prism_commit_spin")).length,1);});

test("Edge CORS explicitly allows trusted origins and denies others before auth",async()=>{
 calls.length=0;const good=await handle(new Request("https://mock.invalid",{method:"OPTIONS",headers:{Origin:"https://foodjubi.github.io"}}));assert.equal(good.status,204);assert.equal(good.headers.get("access-control-allow-origin"),"https://foodjubi.github.io");const bad=await handle(new Request("https://mock.invalid",{method:"OPTIONS",headers:{Origin:"https://untrusted.invalid"}}));assert.equal(bad.status,403);assert.equal(bad.headers.get("access-control-allow-origin"),null);assert.equal(calls.length,0);
});
