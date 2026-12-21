// Only the same-origin OWL_AI text path can use public access. Other projects require bearer auth.
import {runRuntime,runtimeStatus} from "../owl-intelligence-core/runtime.mjs";
const MAX_BODY=4096;
function reply(res,status,body){
 res.statusCode=status;
 res.setHeader("Content-Type","application/json; charset=utf-8");
 res.end(JSON.stringify(body));
}
export function originAllowed(origin,env=process.env){
 if(origin===undefined)return true; // public access also requires a matching Origin below
 if(typeof origin!=="string")return false;
 const hosts=["https://aistudioowl.vercel.app"];
 for(const v of [env.VERCEL_URL,env.VERCEL_BRANCH_URL,env.VERCEL_PROJECT_PRODUCTION_URL])if(typeof v==="string"&&/^[a-z0-9.-]+\.vercel\.app$/i.test(v))hosts.push("https://"+v);
 if(env.VERCEL!=="1")hosts.push("http://localhost:5173","http://127.0.0.1:5173");
 return hosts.includes(origin);
}
export function createHandler({env=process.env,run=runRuntime,status=runtimeStatus}={}){
 return async function handler(req,res){
  res.setHeader("Cache-Control","no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  if(!originAllowed(req.headers?.origin,env))return reply(res,403,{error:"origin"});
  if(req.method==="GET")return reply(res,200,status(env));
  if(req.method!=="POST"){res.setHeader("Allow","GET, POST");return reply(res,405,{error:"method"})}
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.["content-type"]||""))return reply(res,415,{error:"content_type"});
  const length=req.headers?.["content-length"];
  if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))return reply(res,413,{error:"body_too_large"});
  let body;
  try{
   const raw=typeof req.body==="string"?req.body:JSON.stringify(req.body);
   if(typeof raw!=="string")throw Error();
   if(Buffer.byteLength(raw,"utf8")>MAX_BODY)return reply(res,413,{error:"body_too_large"});
   body=JSON.parse(raw);
  }catch{return reply(res,400,{error:"invalid_json"})}
  try{
   const {origin,host,authorization}=req.headers||{};
   const visitorIp=origin && origin==="https://"+host && env.VERCEL==="1"
    ? req.headers["x-vercel-forwarded-for"] : undefined;
   const result=await run({authorization,body,env,visitorIp});
   if(result.status===429)res.setHeader("Retry-After","60");
   return reply(res,result.status,result.body);
  }catch{return reply(res,503,{error:"runtime_unavailable"})}
 };
}
export default createHandler();
