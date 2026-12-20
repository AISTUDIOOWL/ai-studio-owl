// A single conditional INSERT is atomic even across separate serverless instances.
// The D1 write transaction uses its primary DB. Do not implement a read-then-write or memory fallback.
import {createHash,randomUUID} from "node:crypto";
import {runtimeProjects} from "./runtime-auth.mjs";
export const DEFAULT_LIMITS=Object.freeze({globalDaily:30,principalDaily:9,globalMinute:6,principalMinute:3});
export const RESERVE_SQL=`
INSERT INTO owl_runtime_reservations (id,day,minute,principal,project,attempts)
SELECT ?1,date('now'),CAST(unixepoch()/60 AS INTEGER),?2,?3,CAST(?4 AS INTEGER)
WHERE (SELECT COALESCE(SUM(attempts),0) FROM owl_runtime_reservations WHERE day=date('now'))+CAST(?4 AS INTEGER)<=CAST(?5 AS INTEGER)
AND (SELECT COALESCE(SUM(attempts),0) FROM owl_runtime_reservations WHERE day=date('now') AND principal=?2)+CAST(?4 AS INTEGER)<=CAST(?6 AS INTEGER)
AND (SELECT COALESCE(SUM(attempts),0) FROM owl_runtime_reservations WHERE minute=CAST(unixepoch()/60 AS INTEGER))+CAST(?4 AS INTEGER)<=CAST(?7 AS INTEGER)
AND (SELECT COALESCE(SUM(attempts),0) FROM owl_runtime_reservations WHERE minute=CAST(unixepoch()/60 AS INTEGER) AND principal=?2)+CAST(?4 AS INTEGER)<=CAST(?8 AS INTEGER)
RETURNING id
`;
export function validD1Config(c){return c&&/^[a-f0-9]{32}$/i.test(c.account||"")&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(c.database||"")&&typeof c.token==="string"&&c.token.length>=20}
export function boundedLimits(env={}){
 const get=(name,defaultValue)=>{const v=env[name];if(v===undefined||v==="")return defaultValue;if(!/^\d+$/.test(v))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>0&&n<=defaultValue?n:null};
 const limits={globalDaily:get("OWL_CORE_GLOBAL_DAILY",30),principalDaily:get("OWL_CORE_PRINCIPAL_DAILY",9),
   globalMinute:get("OWL_CORE_GLOBAL_MINUTE",6),principalMinute:get("OWL_CORE_PRINCIPAL_MINUTE",3)};
 return Object.values(limits).every(Number.isSafeInteger)&&limits.principalDaily<=limits.globalDaily&&
 limits.principalMinute<=limits.globalMinute&&limits.globalMinute<=limits.globalDaily&&limits.principalMinute<=limits.principalDaily?limits:null;
}
export function reservationParams({principalId,project,attempts},limits=DEFAULT_LIMITS,id=randomUUID()){
 if(!/^[a-z0-9_-]{1,64}$/.test(principalId||"")||!runtimeProjects.includes(project)||!Number.isInteger(attempts)||attempts<1||attempts>3)throw Error("Invalid reservation");
 // Stable pseudonym; access key rotations do not reset a principal's quota.
 const principal=createHash("sha256").update("owl-runtime-v1:"+principalId).digest("hex");
 return [id,principal,project,attempts,limits.globalDaily,limits.principalDaily,limits.globalMinute,limits.principalMinute];
}
export function createD1Quota({config,limits=DEFAULT_LIMITS,request=fetch}={}){
 if(!validD1Config(config))throw Error("Quota storage not configured");
 const url="https://api.cloudflare.com/client/v4/accounts/"+config.account+"/d1/database/"+config.database+"/query";
 return async function reserveQuota(input){
  const params=reservationParams(input,limits);
  let data;
  try{
   const r=await request(url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.token},
    body:JSON.stringify({sql:RESERVE_SQL,params:params.map(String)}),redirect:"error",signal:AbortSignal.timeout(6000)});
   if(!r.ok)throw Error("Quota HTTP");
   data=await r.json();
  }catch{throw Error("Quota storage unavailable")}
  // A denied conditional insert returns zero rows; any ambiguous or invalid response fails closed.
  const result=Array.isArray(data?.result)&&data.result.length===1?data.result[0]:null;
  if(data?.success!==true||result?.success!==true||!Array.isArray(result.results))throw Error("Quota storage unavailable");
  if(result.results.length===0)return false;
  if(result.results.length!==1||result.results[0]?.id!==params[0])throw Error("Quota storage invalid");
  return true;
 };
}
