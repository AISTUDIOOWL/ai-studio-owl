import {verifiedRegistry} from "./catalog.mjs";
import {parseAccessKeys} from "./runtime-auth.mjs";
import {validD1Config,boundedLimits} from "./runtime-quota.mjs";
const exactModels=new Map([["gemini","gemini-3.1-flash-lite"],["openrouter","openrouter/free"],["cloudflare","@cf/openai/gpt-oss-120b"]]);
const requiredKeys={gemini:["GEMINI_API_KEY"],openrouter:["OPENROUTER_API_KEY"],cloudflare:["CLOUDFLARE_ACCOUNT_ID","CLOUDFLARE_API_TOKEN"]};
const SEVEN_DAYS=7*86400000;
function parseApprovals(env,now){
 try{
  const raw=JSON.parse(env.OWL_CORE_RUNTIME_APPROVALS||"[]");
  if(!Array.isArray(raw))return [];
  return verifiedRegistry(raw,now).filter(p=>exactModels.get(p.provider)===p.model&&p.expiresAt<=now+SEVEN_DAYS&&requiredKeys[p.provider]?.every(k=>typeof env[k]==="string"&&env[k].length>0));
 }catch{return []}
}
export function readRuntimeConfig(env=process.env,now=Date.now()){
 if(env.OWL_CORE_RUNTIME_ENABLED!=="1")return {enabled:false};
 const freeUntil=Number(env.OWL_CORE_STORAGE_FREE_UNTIL_MS);
 const storage={account:env.OWL_CORE_D1_ACCOUNT_ID,database:env.OWL_CORE_D1_DATABASE_ID,token:env.OWL_CORE_D1_TOKEN};
 const limits=boundedLimits(env);
 const keys=parseAccessKeys(env.OWL_CORE_ACCESS_KEYS,now);
 const registry=parseApprovals(env,now);
 if(!Number.isSafeInteger(freeUntil)||freeUntil<=now||freeUntil>now+SEVEN_DAYS||!validD1Config(storage)||!limits||!keys.length||!registry.length)return {enabled:false};
 return {enabled:true,storage,limits,keys,registry,mode:"free"};
}
