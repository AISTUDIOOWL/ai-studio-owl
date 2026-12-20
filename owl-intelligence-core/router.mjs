import {generateFree} from "./providers.mjs";
const projects = new Set(["owl-ai","owl-image-analysis","owl-character-factory","world-owl-survival"]);
const order = ["gemini","openrouter","cloudflare"];
// Registry is trusted server configuration, never request data.
// Empty registry intentionally disables all providers until verified.
export function createRouter({registry=[],generate=generateFree}={}) {
  const policies = registry.filter(p=>p && order.includes(p.provider) && typeof p.model==="string" && p.verifiedFree===true && p.billingDisabled===true && p.capability==="text").map(p=>Object.freeze({...p}));
  return async function route({project,mode="free",prompt,provider="auto",capability="text"}={}) {
    if (!projects.has(project)) throw new Error("Project unavailable");
    if (mode!=="free") throw new Error("Premium disabled");
    if (capability!=="text") throw new Error("Capability unavailable");
    if (typeof prompt!=="string" || !prompt.trim() || prompt.length>8000) throw new Error("Invalid prompt");
    if (provider!=="auto" && !order.includes(provider)) throw new Error("Unknown provider");
    const candidates=order.filter(p=>provider==="auto"||p===provider).map(p=>policies.find(x=>x.provider===p)).filter(Boolean);
    for (const policy of candidates) {
      try {
        const result=await generate({provider:policy.provider,model:policy.model,prompt,policy});
        return {...result,mode:"free"};
      } catch { /* Never return upstream secrets or switch to paid models. */ }
    }
    throw new Error("No verified free provider available");
  };
}
