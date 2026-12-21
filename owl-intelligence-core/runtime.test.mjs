import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {mkdtempSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {hashAccessKey,parseAccessKeys,authenticateAccess} from "./runtime-auth.mjs";
import {DEFAULT_LIMITS,RESERVE_SQL,reservationParams,createD1Quota,boundedLimits} from "./runtime-quota.mjs";
import {readRuntimeConfig} from "./runtime-config.mjs";
import {runRuntime,validateRuntimeBody} from "./runtime.mjs";
import {createHandler,originAllowed} from "../api/owl-core.js";
const now=Date.now(),key="owl_"+"a".repeat(43),auth="Bearer "+key;
const approvals=[
 {id:"gemini-flash",provider:"gemini",model:"gemini-3.1-flash-lite"},
 {id:"openrouter-free-router",provider:"openrouter",model:"openrouter/free"},
 {id:"workers-ai",provider:"cloudflare",model:"@cf/openai/gpt-oss-120b"}
].map(p=>({...p,capability:"text",verifiedFree:true,billingDisabled:true,expiresAt:now+60000}));
const entry={id:"tester",sha256:hashAccessKey(key),projects:["owl-ai","owl-image-analysis"],expiresAt:now+60000};
const env={OWL_CORE_RUNTIME_ENABLED:"1",OWL_CORE_STORAGE_FREE_UNTIL_MS:String(now+60000),OWL_CORE_D1_ACCOUNT_ID:"a".repeat(32),
 OWL_CORE_D1_DATABASE_ID:"11111111-1111-1111-1111-111111111111",OWL_CORE_D1_TOKEN:"test-".repeat(10),
 OWL_CORE_ACCESS_KEYS:JSON.stringify([entry]),OWL_CORE_RUNTIME_APPROVALS:JSON.stringify(approvals),
 GEMINI_API_KEY:"test",OPENROUTER_API_KEY:"test",CLOUDFLARE_ACCOUNT_ID:"a".repeat(32),CLOUDFLARE_API_TOKEN:"test"};
const chat={project:"owl-ai",mode:"free",lang:"pt-BR",prompt:"test"};
const image={project:"owl-image-analysis",mode:"free",lang:"en",metrics:{mediaType:"video",frames:12,durationSec:2,avgLightPct:60,avgChangePct:15,sceneCuts:2,stillFrames:1}};
const never=()=>{throw Error("unexpected upstream call")};
const approvalEnv=p=>({...env,OWL_CORE_RUNTIME_APPROVALS:JSON.stringify(p)});
const result=(overrides={})=>runRuntime({authorization:auth,body:chat,env,now:()=>now,request:never,quotaFactory:()=>async()=>true,generate:async({provider,model,system})=>({provider,model,output:system.includes("OWL_AI")?"valid answer":"scene answer"}),...overrides});
test("secure configuration defaults off, rejects missing or expired gates and raised limits",()=>{
 assert.equal(readRuntimeConfig({},now).enabled,false);
 assert.equal(readRuntimeConfig(env,now).enabled,true);
 for(const name of ["OWL_CORE_D1_TOKEN","OWL_CORE_D1_DATABASE_ID","OWL_CORE_ACCESS_KEYS","OWL_CORE_RUNTIME_APPROVALS","OWL_CORE_STORAGE_FREE_UNTIL_MS"])assert.equal(readRuntimeConfig({...env,[name]:""},now).enabled,false,name);
 assert.equal(readRuntimeConfig({...env,OWL_CORE_STORAGE_FREE_UNTIL_MS:String(now)},now).enabled,false);
 assert.equal(readRuntimeConfig({...env,OWL_CORE_STORAGE_FREE_UNTIL_MS:String(now+8*86400000)},now).enabled,false);
 assert.equal(boundedLimits({OWL_CORE_GLOBAL_DAILY:"31"}),null);
 assert.equal(readRuntimeConfig(approvalEnv([{...approvals[0],model:"gemini-paid"}]),now).enabled,false);
});
test("keys are scoped, hashed, expiring and unambiguous",()=>{
 const list=parseAccessKeys(env.OWL_CORE_ACCESS_KEYS,now);
 assert.equal(authenticateAccess(auth,list,now).id,"tester");
 assert.equal(authenticateAccess("Bearer "+key.replace(/a$/,"b"),list,now),null);
 assert.equal(authenticateAccess(auth,list,now+60000),null);
 assert.deepEqual(parseAccessKeys(JSON.stringify([entry,{...entry,id:"other"}]),now),[]);
});
test("rejects invalid inputs, premium and arbitrary providers, media and personal fields",()=>{
 for(const body of [{...chat,mode:"premium"},{...chat,provider:"gemini"},{...chat,project:"world-owl-survival"},{...chat,project:"owl-gridbreakers"},{...chat,prompt:"x".repeat(801)},{...image,metrics:{...image.metrics,face:"private"}},{...image,metrics:{...image.metrics,filename:"secret"}},{...image,metrics:{...image.metrics,sceneCuts:99}},{...image,prompt:"transcript"}])assert.equal(validateRuntimeBody(body),null);
 assert.ok(validateRuntimeBody(chat));assert.ok(validateRuntimeBody(image));
});
test("no quota or generation when disabled, unauthenticated, invalid or unauthorized",async()=>{
 for(const [overrides,expected] of [[{env:{}},503],[{authorization:""},401],[{body:{...chat,mode:"paid"}},400],[{env:{...env,OWL_CORE_ACCESS_KEYS:JSON.stringify([{...entry,projects:["owl-image-analysis"]}])}},403]])assert.equal((await result({...overrides,quotaFactory:never,generate:never})).status,expected);
});
test("quota failure or denial prevents any provider call",async()=>{
 assert.equal((await result({quotaFactory:()=>async()=>false,generate:never})).status,429);
 assert.equal((await result({quotaFactory:()=>async()=>{throw Error("private token")},generate:never})).status,503);
});
test("auth then atomic reservation then trusted system and approved provider; no raw metadata",async()=>{
 const events=[];
 const r=await result({body:image,quotaFactory:()=>async(input)=>{events.push("reserve");assert.equal(input.attempts,3);assert.equal(input.principalId,"tester");return true},generate:async({provider,model,prompt,system})=>{events.push("generate");assert.equal(provider,"gemini");assert.ok(system.includes("not the original media"));assert.ok(prompt.includes("avgLightPct"));return {provider,model,output:"valid"}}});
 assert.deepEqual(events,["reserve","generate"]);assert.deepEqual(r.body,{mode:"free",provider:"gemini",model:"gemini-3.1-flash-lite",output:"valid"});
});
test("openrouter preflight blocks request when pricing or quota cannot be verified",async()=>{
 for(const keyData of [{is_free_tier:false},{is_free_tier:true,free_model_daily_requests:{remaining:0}}]){
  assert.equal((await result({env:approvalEnv([approvals[1]]),request:async()=>Response.json({data:keyData}),generate:never})).status,503);
 }
 const r=await result({env:approvalEnv([approvals[1]]),request:async url=>Response.json({data:url.endsWith("/key")?{is_free_tier:true,free_model_daily_requests:{remaining:10}}:[{id:"openrouter/free",pricing:{prompt:"0",completion:"0",request:"0.01"}}]}),generate:never});
 assert.equal(r.status,503);
});
test("approved free fallback skips failed upstream, only verified zero pricing",async()=>{
 const calls=[];
 const r=await result({request:async url=>Response.json({data:url.endsWith("/key")?{is_free_tier:true,free_model_daily_requests:{remaining:1}}:[{id:"openrouter/free",pricing:{prompt:"0",completion:"0",request:"0"}}]}),generate:async({provider,model})=>{calls.push(provider);if(provider==="gemini")throw Error("failed");return {provider,model,output:"free"}}});
 assert.deepEqual(calls,["gemini","openrouter"]);assert.equal(r.body.provider,"openrouter");
});
test("D1 SQL quotas survive reopening DB and numeric strings cannot bypass limit",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"owl-quota-"));const file=join(dir,"quota.db");let db=new DatabaseSync(file);
 try{
  db.exec(readFileSync(new URL("./quota-schema.sql",import.meta.url),"utf8"));
  const reserve=({principalId="a",...overrides}={})=>{const values=reservationParams({principalId,project:"owl-ai",attempts:3,...overrides},DEFAULT_LIMITS);return db.prepare(RESERVE_SQL).all(Object.fromEntries(values.map((v,i)=>[String(i+1),String(v)]))).length===1};
  assert.equal(reserve(),true);assert.equal(reserve(),false);assert.equal(reserve({principalId:"b"}),true);assert.equal(reserve({principalId:"c"}),false);
  db.close();db=new DatabaseSync(file);
  assert.equal(reserve({principalId:"c"}),false);
  db.exec("UPDATE owl_runtime_reservations SET minute=minute-1");
  assert.equal(reserve(),true);
  db.exec("UPDATE owl_runtime_reservations SET minute=minute-1");
  assert.equal(reserve(),true);
  db.exec("UPDATE owl_runtime_reservations SET minute=minute-1");
  assert.equal(reserve(),false);
  for(let i=0;i<6;i++){db.exec("UPDATE owl_runtime_reservations SET minute=minute-1");assert.equal(reserve({principalId:"new"+i}),true)}
  db.exec("UPDATE owl_runtime_reservations SET minute=minute-1");
  assert.equal(reserve({principalId:"overflow"}),false);
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
});
test("D1 REST adapter only trusts exact reservation acknowledgement",async()=>{
 const config=readRuntimeConfig(env,now).storage;
 const input={principalId:"tester",project:"owl-ai",attempts:3};
 const factory=fn=>createD1Quota({config,request:async(url,options)=>{assert.ok(url.endsWith("/query"));const payload=JSON.parse(options.body);assert.equal(payload.sql,RESERVE_SQL);assert.equal(payload.params[3],"3");return Response.json(fn(payload.params[0]))}});
 assert.equal(await factory(id=>({success:true,result:[{success:true,results:[{id}]}]}))(input),true);
 assert.equal(await factory(()=>({success:true,result:[{success:true,results:[]}]}))(input),false);
 await assert.rejects(factory(()=>({success:true,result:[{success:true,results:[{id:"wrong"}]}]}))(input));
 await assert.rejects(factory(()=>({success:false}))(input));
});
test("HTTP guard blocks origins, content types and oversize; status exposes no secrets",async()=>{
 assert.equal(originAllowed("https://evil.vercel.app",env),false);
 assert.equal(originAllowed("https://aistudioowl.vercel.app",env),true);
 const handler=createHandler({env,run:async()=>({status:200,body:{output:"ok"}})});
 async function invoke(req){const headers={};let body;const res={setHeader:(k,v)=>headers[k]=v,end:s=>body=JSON.parse(s)};await handler(req,res);return {status:res.statusCode,headers,body}}
 const get=await invoke({method:"GET",headers:{}});assert.deepEqual(get.body,{status:"configured",mode:"free"});assert.equal(get.headers["Cache-Control"],"no-store");
 assert.equal((await invoke({method:"POST",headers:{origin:"https://evil.example"}})).status,403);
 assert.equal((await invoke({method:"PUT",headers:{}})).status,405);
 assert.equal((await invoke({method:"POST",headers:{"content-type":"text/plain"}})).status,415);
 assert.equal((await invoke({method:"POST",headers:{"content-type":"application/json"},body:"x".repeat(4097)})).status,413);
 assert.equal((await invoke({method:"POST",headers:{"content-type":"application/json"},body:"not json"})).status,400);
});

const publicEnv={...env,VERCEL:"1",OWL_CORE_ACCESS_KEYS:undefined,OWL_CORE_VISITOR_SECRET:"e".repeat(64),OWL_CORE_PUBLIC_CHAT:"1"};
const visit={env:publicEnv,authorization:undefined,visitorIp:"192.0.2.4"};
test("public chat is explicitly enabled, text only, and only spends one Cloudflare reservation",async()=>{
 const ids=[];
 const quotaFactory=()=>async input=>{
  assert.equal(input.project,"owl-ai");
  assert.equal(input.attempts,1);
  assert.match(input.principalId,/^[a-f0-9]{64}$/);
  ids.push(input.principalId);
  return true;
 };
 for(const visitorIp of [visit.visitorIp,visit.visitorIp,"2001:db8::1"]){
  const response=await result({...visit,visitorIp,quotaFactory});
  assert.equal(response.status,200);
  assert.equal(response.body.provider,"cloudflare");
 }
 assert.equal(ids[0],ids[1]);
 assert.notEqual(ids[0],ids[2]);
 assert.equal((await result({...visit,quotaFactory:()=>async()=>false,generate:never})).status,429);
 assert.equal((await result({...visit,quotaFactory:()=>never,generate:never})).status,503);
});
test("no public escalation or fallback to paid, private or disabled services",async()=>{
 for(const overrides of [{body:image},{authorization:"Bearer wrong"},{visitorIp:undefined},{visitorIp:"1.1.1.1, 2.2.2.2"},
  {body:{...chat,mode:"paid"}},{body:{...chat,provider:"gemini"}},{body:{...chat,prompt:"a".repeat(801)}}]){
  const r=await result({...visit,...overrides,quotaFactory:never,generate:never});
  assert.ok([400,401,403].includes(r.status));
 }
 for(const field of ["OWL_CORE_PUBLIC_CHAT","OWL_CORE_VISITOR_SECRET","VERCEL","CLOUDFLARE_API_TOKEN","OWL_CORE_RUNTIME_ENABLED","OWL_CORE_STORAGE_FREE_UNTIL_MS"]){
  assert.equal(readRuntimeConfig({...publicEnv,[field]:""},now).enabled,false,field);
 }
});
test("only Vercel client address and matching origin enable visitor access",async()=>{
 const handler=createHandler({env:publicEnv,run:args=>result({...args,env:publicEnv})});
 const host="aistudioowl.vercel.app";
 async function send(extra={},method="POST"){
  const headers={host,"content-type":"application/json","x-forwarded-for":"198.51.100.8",origin:"https://"+host,"x-vercel-forwarded-for":visit.visitorIp,...extra};
  const res={setHeader(){},end(s){this.body=JSON.parse(s)}};
  await handler({method,headers,body:chat},res);
  return res;
 }
 assert.deepEqual((await send({},"GET")).body,{publicChat:true,status:"disabled",mode:"free"});
 assert.equal((await send()).statusCode,200);
 for(const extra of [{origin:undefined},{host:"example.org"},{"x-vercel-forwarded-for":undefined}]){
  assert.equal((await send(extra)).statusCode,401);
 }
});
