// Internal gateway only. Do not expose until durable quota and authentication are wired.
export function createGateway({authenticate,reserveQuota,route}={}) {
 if (![authenticate,reserveQuota,route].every(x=>typeof x==="function")) throw new Error("Gateway dependencies required");
 return async function gateway({authorization,body}={}) {
  const principal=await authenticate(authorization);
  if (!principal || typeof principal.id!=="string" || !principal.id) return {status:401,body:{error:"Unauthorized"}};
  if (!body || typeof body!=="object" || Array.isArray(body)) return {status:400,body:{error:"Invalid request"}};
  const {project,prompt,provider="auto",mode="free",capability="text"}=body;
  if (mode!=="free" || capability!=="text" || !["owl-ai","owl-image-analysis","owl-character-factory","world-owl-survival"].includes(project) || !["auto","gemini","openrouter","cloudflare"].includes(provider) || typeof prompt!=="string" || !prompt.trim() || prompt.length>8000) return {status:400,body:{error:"Unsupported request"}};
  // Reserve up to three upstream attempts atomically; deny on quota failure.
  try {
   if (await reserveQuota({principalId:principal.id,project,attempts:provider==="auto"?3:1})!==true) return {status:429,body:{error:"Quota unavailable"}};
   const result=await route({project,prompt,provider,mode,capability});
   return {status:200,body:{provider:result.provider,model:result.model,output:result.output,mode:"free"}};
  } catch { return {status:503,body:{error:"Service unavailable"}}; }
 };
}
