// Server-only operator smoke. No endpoint, no user prompts, no paid fallback.
// All provider HTTP calls are injected for offline tests.
import {verifiedRegistry} from "./catalog.mjs";
import {generateFree} from "./providers.mjs";
import {createRouter} from "./router.mjs";
import {createGateway} from "./gateway.mjs";

const FIXED_PROMPT = "Reply with just OWL_OK.";
const OR_MODELS = [
  ["gpt-oss-120b", "openai/gpt-oss-120b:free"],
  ["gpt-oss-20b", "openai/gpt-oss-20b:free"]
];
const elapsed = start => Math.max(0, Math.round(performance.now()-start));
const isZero = x => x === 0 || (typeof x === "string" && /^0(?:\.0+)?$/.test(x));
class ProbeError extends Error {
  constructor(code) { super(code); this.code = code; }
}
async function getJson(request,url,headers) {
  let response;
  try {
    response=await request(url,{method:"GET",headers,redirect:"error",signal:AbortSignal.timeout(10000)});
  } catch { throw new ProbeError("network_error"); }
  if (!response.ok) throw new ProbeError("http_"+(Number.isInteger(response.status)?response.status:"error"));
  try { return await response.json(); }
  catch { throw new ProbeError("invalid_response"); }
}
function requireEnv(env,name) {
  if (typeof env[name]!=="string" || !env[name].trim()) throw new ProbeError("missing_configuration");
  return env[name];
}
function operatorApprovals(env,now) {
  // This is an explicit operator attestation, NOT evidence derived from a model list.
  // Do not set before checking the account's free-only plan, quota and exact model.
  try {
    const a=JSON.parse(env.OWL_CORE_FREE_APPROVALS || "[]");
    return Array.isArray(a)?verifiedRegistry(a,now):[];
  } catch { return []; }
}
async function smoke(policy,{request,env,now}) {
  // One fixed admin operation, never exported as a public API. The quota is
  // intentionally in-process only; a public gateway requires durable storage.
  let remaining=1, usage;
  const route=createRouter({registry:[policy],now,generate:async args=>{
    const result=await generateFree({...args,request,env,now});
    usage=result.usage;
    return result;
  }});
  const gateway=createGateway({
    authenticate:async token=>token==="internal-smoke"?{id:"preview-smoke"}:null,
    reserveQuota:async ({attempts})=>{if(attempts!==1||remaining!==1)return false;remaining=0;return true},
    route
  });
  const result=await gateway({authorization:"internal-smoke",body:{
    project:"owl-ai",provider:policy.provider,mode:"free",capability:"text",prompt:FIXED_PROMPT
  }});
  if(result.status!==200 || !/\bOWL_OK\b/.test(result.body.output)) return {generation:"failed"};
  // Never emit provider text, ids, key details, response bodies or raw errors.
  return {generation:"passed",cost:policy.provider==="openrouter"&&usage?.cost===0?"zero_reported":"free_plan_attested"};
}
async function gemini(ctx) {
  const {env,request,now,live,approvals}=ctx;
  const headers={"x-goog-api-key":requireEnv(env,"GEMINI_API_KEY")};
  const data=await getJson(request,"https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",headers);
  if(!Array.isArray(data.models))throw new ProbeError("invalid_response");
  const models=data.models.filter(x=>typeof x?.name==="string"&&x.name.length<=167&&/^models\/gemini-[a-z0-9.-]+$/.test(x.name)&&x.supportedGenerationMethods?.includes("generateContent"));
  const policy=approvals.find(a=>a.provider==="gemini"&&models.some(m=>m.name==="models/"+a.model));
  const base={connection:"passed",candidateCount:models.length,candidates:models.filter(m=>m.name.includes("flash")).slice(0,10).map(m=>m.name.slice(7)),generation:"not_requested"};
  if(!live)return base;
  if(!policy)return {...base,generation:"blocked_free_plan_unverified"};
  return {...base,...await smoke(policy,{env,request,now}),model:policy.model};
}
async function openrouter(ctx) {
  const {env,request,now,live}=ctx;
  const headers={Authorization:"Bearer "+requireEnv(env,"OPENROUTER_API_KEY")};
  const key=await getJson(request,"https://openrouter.ai/api/v1/key",headers);
  if(!key.data||typeof key.data!=="object")throw new ProbeError("invalid_response");
  const data=await getJson(request,"https://openrouter.ai/api/v1/models",headers);
  if(!Array.isArray(data.data))throw new ProbeError("invalid_response");
  // Require exact catalog model, zero token AND any advertised other prices,
  // no arbitrary model name, no paid fallback, no management key.
  const validFree= m => {
    const p=m?.pricing, id=m?.id;
    return typeof id==="string" && (/^[a-z0-9._-]+\/[a-z0-9._-]+:free$/i.test(id)||id==="openrouter/free") && id.length<=160
      && p && isZero(p.prompt)&&isZero(p.completion) && Object.values(p).every(isZero)
      && (!m.architecture?.output_modalities || m.architecture.output_modalities.includes("text"));
  };
  const free=data.data.filter(validFree);
  const models=OR_MODELS.filter(([,id])=>free.some(m=>m.id===id));
  // Existing catalog families only. Prefer coding Qwen, then Qwen text,
  // then DeepSeek. Never accept other publishers or an arbitrary paid route.
  for(const m of free) {
    const id=m.id;
    if(id.startsWith("qwen/"))models.push([id.includes("coder")?"qwen-coder":"qwen-general",id]);
    else if(id.startsWith("deepseek/"))models.push(["deepseek",id]);
    else if(id==="openrouter/free")models.push(["openrouter-free-router",id]);
  }
  models.sort((a,b)=>{
    const order=["gpt-oss-120b","gpt-oss-20b","qwen-coder","qwen-general","deepseek","openrouter-free-router"];
    return order.indexOf(a[0])-order.indexOf(b[0]) || a[1].localeCompare(b[1]);
  });
  // Only public model names with safe characters; never output provider data/key details.
  const base={connection:"passed",candidateCount:models.length,zeroPriceFreeModelCount:free.length,
    eligibleModels:models.slice(0,12).map(([,id])=>id),zeroPriceFreeModels:free.slice(0,16).map(m=>m.id),generation:"not_requested"};
  if(!live)return base;
  if(key.data.is_free_tier!==true || key.data.is_management_key===true ||
      key.data.is_provisioning_key===true) return {...base,generation:"blocked_free_plan_unverified"};
  const remaining=key.data.free_model_daily_requests?.remaining;
  if(!Number.isSafeInteger(remaining)||remaining<=0)return {...base,generation:"blocked_quota_unverified"};
  if(!models.length)return {...base,generation:"blocked_model_unavailable"};
  const [id,model]=models[0];
  const policy={id,provider:"openrouter",model,capability:"text",verifiedFree:true,billingDisabled:true,expiresAt:now()+60000};
  return {...base,...await smoke(policy,{env,request,now}),model};
}
async function cloudflare(ctx) {
  const {env,request,now,live,approvals}=ctx;
  const account=requireEnv(env,"CLOUDFLARE_ACCOUNT_ID");
  if(!/^[a-f0-9]{32}$/i.test(account))throw new ProbeError("invalid_configuration");
  const headers={Authorization:"Bearer "+requireEnv(env,"CLOUDFLARE_API_TOKEN")};
  const data=await getJson(request,"https://api.cloudflare.com/client/v4/accounts/"+account+"/ai/models/search?per_page=100",headers);
  if(data.success!==true||!Array.isArray(data.result))throw new ProbeError("invalid_response");
  const models=data.result.filter(m=>typeof m?.name==="string"&&m.name.length<=160&&/^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(m.name)&&m.task?.name==="Text Generation");
  const policy=approvals.find(a=>a.provider==="cloudflare"&&models.some(m=>m.name===a.model));
  const base={connection:"passed",candidateCount:models.length,candidates:models.slice(0,10).map(m=>m.name),generation:"not_requested"};
  if(!live)return base;
  if(!policy)return {...base,generation:"blocked_free_plan_unverified"};
  return {...base,...await smoke(policy,{env,request,now}),model:policy.model};
}
export async function probeCloud({env=process.env,request=fetch,now=Date.now,live=false}={}) {
  // Protect against accidental execution in production or in normal CI.
  if(env.VERCEL_ENV!=="preview" || env.VERCEL!=="1")return {status:"skipped",reason:"preview_only",providers:[]};
  const approvals=operatorApprovals(env,now());
  const ctx={env,request,now,live,approvals};
  const providers=await Promise.all(Object.entries({gemini,openrouter,cloudflare}).map(async ([provider,probe])=>{
    const start=performance.now();
    try{return {provider,...await probe(ctx),durationMs:elapsed(start)}}
    catch(e){return {provider,connection:"failed",generation:"not_run",reason:e instanceof ProbeError?e.code:"internal_error",durationMs:elapsed(start)}}
  }));
  const status=live&&providers.every(p=>p.generation==="passed")?"passed":
    !live&&providers.every(p=>p.connection==="passed")?"passed":"partial";
  return {status,mode:live?"live":"metadata",providers};
}
