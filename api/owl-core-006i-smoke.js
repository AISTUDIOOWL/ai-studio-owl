// Isolated, expiring 006I Preview integration test. Never merge into main.
import {createHash,randomBytes,timingSafeEqual,publicEncrypt,constants} from "node:crypto";
import {createHandler} from "./owl-core.js";
import {runRuntime} from "../owl-intelligence-core/runtime.mjs";
import {validD1Config} from "../owl-intelligence-core/runtime-quota.mjs";
const BRANCH="test/owl-intelligence-core-006i-live";
const hash=x=>createHash("sha256").update(x).digest("hex");
const SCHEMA=[
 "CREATE TABLE IF NOT EXISTS owl_runtime_reservations (id TEXT PRIMARY KEY NOT NULL, day TEXT NOT NULL, minute INTEGER NOT NULL, principal TEXT NOT NULL, project TEXT NOT NULL CHECK (project IN ('owl-ai','owl-image-analysis')), attempts INTEGER NOT NULL CHECK (attempts BETWEEN 1 AND 3))",
 "CREATE INDEX IF NOT EXISTS owl_runtime_day ON owl_runtime_reservations(day)",
 "CREATE INDEX IF NOT EXISTS owl_runtime_principal_day ON owl_runtime_reservations(day,principal)",
 "CREATE INDEX IF NOT EXISTS owl_runtime_minute ON owl_runtime_reservations(minute,principal)"
];
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");res.setHeader("Content-Type","application/json");res.setHeader("X-Content-Type-Options","nosniff");
 const send=(status,out)=>{res.statusCode=status;return res.end(JSON.stringify(out))};
 let gate;
 try{
  gate=JSON.parse(process.env.OWL_CORE_006I_SMOKE||"{}");
  const challenge=new URL(req.url,"https://localhost").searchParams.get("challenge")||"";
  if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!==BRANCH||req.method!=="GET"||
   !Number.isSafeInteger(gate.expiresAt)||Date.now()>=gate.expiresAt||gate.expiresAt-Date.now()>1200000||
   !/^[a-f0-9]{64}$/.test(gate.challengeHash||"")||!timingSafeEqual(Buffer.from(hash(challenge),"hex"),Buffer.from(gate.challengeHash,"hex")))return send(404,{error:"disabled"});
 }catch{return send(404,{error:"disabled"})}
 let stage="configuration";
 const report={mode:"free",previewOnly:true};
 try{
  const c={account:process.env.OWL_CORE_D1_ACCOUNT_ID,database:process.env.OWL_CORE_D1_DATABASE_ID,token:process.env.OWL_CORE_D1_TOKEN};
  if(!validD1Config(c)&&typeof gate.publicKey==="string"&&typeof c.token==="string"&&c.token.length>=20){
   stage="canonical_database_discovery";
   const account=process.env.CLOUDFLARE_ACCOUNT_ID;
   if(!/^[a-f0-9]{32}$/i.test(account||""))return send(200,{...report,stage,passed:false,reason:"existing account identifier unavailable"});
   const list=await fetch("https://api.cloudflare.com/client/v4/accounts/"+account+"/d1/database?name=owl-core-preview",{headers:{Authorization:"Bearer "+c.token},signal:AbortSignal.timeout(6000),redirect:"error"});
   const data=await list.json().catch(()=>null);
   const matches=Array.isArray(data?.result)?data.result.filter(d=>d.name==="owl-core-preview"&&validD1Config({account,database:d.uuid,token:c.token})):[];
   if(!list.ok||data?.success!==true||matches.length!==1)return send(200,{...report,stage,passed:false,status:list.status,matches:matches.length});
   // Return only the canonical non-credential identifiers, encrypted to the operator's temporary public key.
   const ciphertext=publicEncrypt({key:gate.publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:"sha256"},Buffer.from(JSON.stringify({account,database:matches[0].uuid}))).toString("base64");
   return send(200,{...report,stage,passed:true,databaseFound:true,encryptedIdentifiers:ciphertext});
  }
  if(!validD1Config(c))return send(200,{...report,stage,passed:false,reason:"D1 configuration format",fields:{
   account:{present:!!c.account,valid:/^[a-f0-9]{32}$/i.test(c.account||""),trimValid:/^[a-f0-9]{32}$/i.test(c.account?.trim()||""),sameAsWorkersAI:!!c.account&&c.account===process.env.CLOUDFLARE_ACCOUNT_ID},
   database:{present:!!c.database,valid:/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(c.database||""),trimValid:/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(c.database?.trim()||"")},
   token:{present:!!c.token,valid:typeof c.token==="string"&&c.token.length>=20,trimValid:typeof c.token==="string"&&c.token.trim().length>=20}
  }});
  const base="https://api.cloudflare.com/client/v4/accounts/"+c.account+"/d1/database/"+c.database;
  const headers={Authorization:"Bearer "+c.token,"Content-Type":"application/json"};
  const requestD1=async (url,method,body)=>{
   const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(6000),redirect:"error"});
   const d=await r.json().catch(()=>null);
   if(!r.ok||d?.success!==true)throw Error("d1_failed");
   return d.result;
  };
  stage="database_identity";
  const meta=await requestD1(base,"GET");
  if(meta?.name!=="owl-core-preview")return send(200,{...report,stage,passed:false,reason:"expected dedicated database"});
  report.database="verified";
  stage="schema";
  const sql=async statement=>{
   const results=await requestD1(base+"/query","POST",{sql:statement,params:[]});
   if(!Array.isArray(results)||results.length!==1||results[0]?.success!==true||!Array.isArray(results[0].results))throw Error("query_failed");
   return results[0].results;
  };
  for(const statement of SCHEMA)await sql(statement);
  report.schema="ready";
  stage="runtime_config";
  const key=()=> "owl_"+randomBytes(32).toString("base64url");
  const chatKey=key(),imageKey=key();
  const expiresAt=gate.expiresAt;
  const env={...process.env,OWL_CORE_RUNTIME_ENABLED:"1",OWL_CORE_STORAGE_FREE_UNTIL_MS:String(expiresAt),
   OWL_CORE_GLOBAL_DAILY:"6",OWL_CORE_PRINCIPAL_DAILY:"3",OWL_CORE_GLOBAL_MINUTE:"6",OWL_CORE_PRINCIPAL_MINUTE:"3",
   OWL_CORE_ACCESS_KEYS:JSON.stringify([{id:"006i-preview-chat",sha256:hash(chatKey),projects:["owl-ai"],expiresAt},{id:"006i-preview-image",sha256:hash(imageKey),projects:["owl-image-analysis"],expiresAt}]),
   OWL_CORE_RUNTIME_APPROVALS:JSON.stringify([{id:"openrouter-free-router",provider:"openrouter",model:"openrouter/free",capability:"text",verifiedFree:true,billingDisabled:true,expiresAt}])};
  const counts={d1:0,upstream:0,generation:0,zeroCost:0};
  const request=async(url,opts)=>{
   if(typeof url!=="string")throw Error("unexpected url");
   if(url.startsWith(base+"/query"))counts.d1++;
   else if(url.startsWith("https://openrouter.ai/api/v1/")){
    counts.upstream++;
    if(opts.method==="POST")counts.generation++;
   }else throw Error("unexpected provider");
   const r=await fetch(url,opts);
   if(url.endsWith("/chat/completions")&&r.ok){
    const data=await r.clone().json().catch(()=>null);
    if(data?.usage?.cost===0)counts.zeroCost++;
   }
   return r;
  };
  const api=createHandler({env,run:input=>runRuntime({...input,request})});
  const call=(handler,method,body,token,origin)=>new Promise((resolve,reject)=>{
   const mock={statusCode:0,setHeader(){},end(data){try{resolve({status:this.statusCode,body:JSON.parse(data)})}catch(e){reject(e)}}};
   handler({method,body,headers:{"content-type":"application/json",...(token?{authorization:"Bearer "+token}:{}),...(origin?{origin}:{})}},mock).catch(reject);
  });
  const chat={project:"owl-ai",mode:"free",lang:"en",prompt:"Reply with a short greeting."};
  const image={project:"owl-image-analysis",mode:"free",lang:"en",metrics:{mediaType:"video",frames:8,durationSec:2,avgLightPct:50,avgChangePct:5,sceneCuts:1,stillFrames:2}};
  report.config=(await call(api,"GET")).body.status;
  if(report.config!=="configured")return send(200,{...report,stage,passed:false});
  stage="guard_checks";
  report.anonymous=(await call(api,"POST",chat)).status;
  report.invalidScope=(await call(api,"POST",image,chatKey)).status;
  report.invalidMedia=(await call(api,"POST",{...image,filename:"synthetic.mp4"},imageKey)).status;
  report.invalidOrigin=(await call(api,"POST",chat,chatKey,"https://invalid.example")).status;
  report.guardNoExternalCalls=counts.d1===0&&counts.upstream===0;
  if(report.anonymous!==401||report.invalidScope!==403||report.invalidMedia!==400||report.invalidOrigin!==403||!report.guardNoExternalCalls)return send(200,{...report,stage,passed:false});
  stage="storage_failure";
  const bad=createHandler({env,run:input=>runRuntime({...input,request:async(url,opts)=>{if(url.startsWith(base+"/query"))throw Error("simulated storage outage");return request(url,opts)}})});
  report.storageFailure=(await call(bad,"POST",chat,chatKey)).status;
  report.storageFailureNoProvider=counts.upstream===0;
  if(report.storageFailure!==503||!report.storageFailureNoProvider)return send(200,{...report,stage,passed:false});
  stage="durable_atomic_concurrency";
  const results=await Promise.all([call(api,"POST",chat,chatKey),call(api,"POST",chat,chatKey)]);
  report.chatStatuses=results.map(r=>r.status).sort((a,b)=>a-b);
  const chatOk=results.find(r=>r.status===200);
  report.chatModel=chatOk?.body?.model||null;
  report.chatOutput=typeof chatOk?.body?.output==="string"&&chatOk.body.output.length>0;
  report.chatGenerationCount=counts.generation;
  if(report.chatStatuses.join(",")!=="200,429"||!report.chatOutput||counts.generation!==1||counts.zeroCost!==1)return send(200,{...report,stage,passed:false,counts});
  stage="image_analysis";
  const summary=await call(api,"POST",image,imageKey);
  report.imageStatus=summary.status;
  report.imageModel=summary.body?.model||null;
  report.imageOutput=typeof summary.body?.output==="string"&&summary.body.output.length>0;
  report.imageSecond=(await call(api,"POST",image,imageKey)).status;
  stage="persistent_db_readback";
  const rows=await sql("SELECT project, COUNT(*) AS reservations, SUM(attempts) AS attempts FROM owl_runtime_reservations WHERE day=date('now') GROUP BY project ORDER BY project");
  report.rows=rows.map(r=>({project:r.project,reservations:r.reservations,attempts:r.attempts}));
  report.counts=counts;
  report.passed=report.imageStatus===200&&report.imageOutput&&report.imageSecond===429&&counts.generation===2&&counts.zeroCost===2&&rows.length===2&&rows.every(r=>Number(r.reservations)===1&&Number(r.attempts)===3);
  return send(200,report);
 }catch{return send(200,{...report,stage,passed:false,reason:"stage failure (sanitized)"})}
}
