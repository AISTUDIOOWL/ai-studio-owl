import {verifiedRegistry} from "./catalog.mjs";

// Internal server-only adapters. No public endpoint or automatic paid fallback.
export async function generateFree({provider, model, prompt, system, policy, env = process.env, request = fetch, now = Date.now}) {
  if (!policy || policy.provider !== provider || policy.model !== model || verifiedRegistry([policy],now()).length !== 1) throw new Error("Free policy not verified");
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 8000) throw new Error("Invalid prompt");
  if (typeof model !== "string" || !/^[a-zA-Z0-9@._:/-]+$/.test(model)) throw new Error("Invalid model");
  if (system !== undefined && (typeof system !== "string" || system.length > 2000)) throw new Error("Invalid system context");
  const messages = [...(system ? [{role:"system",content:system}] : []),{role:"user",content:prompt}];
  let url, headers, body;
  const requireKey = name => { if (!env[name]) throw new Error("Provider not configured"); return env[name]; };
  if (provider === "gemini") {
    url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
    headers = {"x-goog-api-key": requireKey("GEMINI_API_KEY")};
    body = {...(system?{system_instruction:{parts:[{text:system}]}}:{}),contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:256}};
  } else if (provider === "openrouter") {
    if (!model.endsWith(":free") && model!=="openrouter/free") throw new Error("Paid model forbidden");
    url = "https://openrouter.ai/api/v1/chat/completions";
    headers = {Authorization:"Bearer "+requireKey("OPENROUTER_API_KEY")};
    body = {model,messages,max_tokens:256,usage:{include:true},provider:{allow_fallbacks:false,max_price:{prompt:0,completion:0,request:0,image:0}}};
  } else if (provider === "cloudflare") {
    const account = requireKey("CLOUDFLARE_ACCOUNT_ID");
    if (!/^[a-f0-9]{32}$/i.test(account) || !model.startsWith("@cf/") || model.includes("..")) throw new Error("Invalid Cloudflare configuration");
    url = "https://api.cloudflare.com/client/v4/accounts/"+account+"/ai/run/"+model;
    headers = {Authorization:"Bearer "+requireKey("CLOUDFLARE_API_TOKEN")};
    body = {messages,max_tokens:256};
  } else throw new Error("Unsupported provider");
  const response = await request(url,{method:"POST",headers:{...headers,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(20000),redirect:"error"});
  if (!response.ok) throw new Error("Provider request failed: "+response.status);
  const data = await response.json();
  if (data.success === false || data.error) throw new Error("Provider rejected request");
  if (provider === "openrouter" && data.usage?.cost !== 0) throw new Error("Zero cost not confirmed");
  const output = provider === "gemini" ? data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") : provider === "openrouter" ? data.choices?.[0]?.message?.content : (data.result?.response ?? data.result?.choices?.[0]?.message?.content);
  if (typeof output !== "string" || !output.trim()) throw new Error("No text returned");
  return {provider,model,output,usage:provider === "gemini" ? data.usageMetadata ?? null : provider === "openrouter" ? data.usage ?? null : data.result?.usage ?? null};
}
// Policy must be supplied exclusively by a trusted server registry, never by a client.
// No models are enabled by this module alone. Provider billing and terms require verification.
