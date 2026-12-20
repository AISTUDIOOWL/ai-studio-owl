// Candidate catalog, not a verified live inventory. Never infer free billing from a family name.
export const catalog = Object.freeze([
  {id:"gemini-flash",provider:"gemini",family:"Gemini",tier:"free",capability:"text",model:null},
  {id:"gpt-oss-120b",provider:"openrouter",family:"OpenAI",tier:"free",capability:"text",model:"openai/gpt-oss-120b:free"},
  {id:"gpt-oss-20b",provider:"openrouter",family:"OpenAI",tier:"free",capability:"text",model:"openai/gpt-oss-20b:free"},
  {id:"openrouter-free-router",provider:"openrouter",family:"OpenRouter Free",tier:"free",capability:"text",model:"openrouter/free"},
  {id:"qwen-general",provider:"openrouter",family:"Qwen",tier:"free",capability:"text",model:null},
  {id:"qwen-coder",provider:"openrouter",family:"Qwen",tier:"free",capability:"text",model:null},
  {id:"qwen-vision",provider:"openrouter",family:"Qwen",tier:"free",capability:"vision",model:null},
  {id:"deepseek",provider:"openrouter",family:"DeepSeek",tier:"free",capability:"text",model:null},
  {id:"workers-ai",provider:"cloudflare",family:"Workers AI",tier:"free",capability:"text",model:null},
  {id:"gpt-premium",provider:"openrouter",family:"OpenAI",tier:"premium",capability:"text",model:null},
  {id:"claude-premium",provider:"openrouter",family:"Claude",tier:"premium",capability:"text",model:null}
].map(x=>Object.freeze({...x,enabled:false})));
export function verifiedRegistry(approvals=[],now=Date.now()) {
  return approvals.filter(a=>a && a.verifiedFree===true && a.billingDisabled===true && Number.isFinite(a.expiresAt) && a.expiresAt>now && a.capability==="text" && typeof a.model==="string" && /^[a-zA-Z0-9@._:/-]{1,160}$/.test(a.model) && !a.model.includes("..") && catalog.some(c=>c.id===a.id && c.provider===a.provider && c.tier==="free" && c.capability===a.capability && (!c.model||c.model===a.model)) && (a.provider!=="openrouter"||(a.model.endsWith(":free")||a.id==="openrouter-free-router"&&a.model==="openrouter/free")) && (!a.id.startsWith("qwen-")||a.model.startsWith("qwen/")) && (a.id!=="deepseek"||a.model.startsWith("deepseek/")) && (a.provider!=="gemini"||/^gemini-[a-z0-9.-]+$/.test(a.model)) && (a.provider!=="cloudflare"||/^@cf\/[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(a.model))).map(a=>Object.freeze({...a}));
}
// Approvals must come from trusted server configuration after live pricing, quota and billing verification.
