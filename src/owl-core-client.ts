export type CoreLang = "en" | "pt-BR" | "es";
export type SceneMetrics = {mediaType:"image"|"video";frames:number;durationSec:number;avgLightPct:number;avgChangePct:number;sceneCuts:number;stillFrames:number};
type Payload = {project:"owl-ai";mode:"free";lang:CoreLang;prompt:string}|{project:"owl-image-analysis";mode:"free";lang:CoreLang;metrics:SceneMetrics};
export function validBetaKey(key:string):boolean { return /^owl_[A-Za-z0-9_-]{43}$/.test(key); }
export async function coreConfigured(publicChat = false):Promise<boolean> {
  try {
    const r=await fetch("/api/owl-core",{cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout(5000)});
    if(!r.ok)return false;
    const status=await r.json();
    return publicChat ? status.publicChat===true : status.status==="configured";
  } catch { return false; }
}
export async function requestCore(payload:Payload,key:string,signal:AbortSignal):Promise<{output:string;provider:string;model:string}> {
  if(payload.project!=="owl-ai"&&!validBetaKey(key)) throw Error("auth");
  const r=await fetch("/api/owl-core",{method:"POST",headers:{"Content-Type":"application/json",...(key?{Authorization:"Bearer "+key}:{})},cache:"no-store",credentials:"same-origin",redirect:"error",signal:AbortSignal.any([signal,AbortSignal.timeout(45000)]),body:JSON.stringify(payload)});
  if(!r.ok) throw Error(r.status===429?"rate":r.status===401||r.status===403?"auth":r.status===503?"offline":"error");
  const result=await r.json();
  if(result.mode!=="free"||typeof result.output!=="string"||!result.output.trim()||result.output.length>2400||!["gemini","openrouter","cloudflare"].includes(result.provider)||typeof result.model!=="string")throw Error("error");
  return {output:result.output,provider:result.provider,model:result.model};
}
