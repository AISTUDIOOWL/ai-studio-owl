import test from "node:test";
import assert from "node:assert/strict";
import {probeCloud} from "./live-cloud.mjs";
import {generateFree} from "./providers.mjs";

const env={VERCEL:"1",VERCEL_ENV:"preview",GEMINI_API_KEY:"gem-secret",OPENROUTER_API_KEY:"or-secret",CLOUDFLARE_API_TOKEN:"cf-secret",CLOUDFLARE_ACCOUNT_ID:"a".repeat(32)};
const now=()=>1000;
const fixtureModel={id:"openai/gpt-oss-120b:free",pricing:{prompt:"0",completion:"0",request:"0",image:"0"}};
const fixtureKey={is_free_tier:true,free_model_daily_requests:{remaining:3}};
const gemModel={name:"models/gemini-2.5-flash",supportedGenerationMethods:["generateContent"]};
const cfModel={name:"@cf/meta/llama-3.1-8b-instruct",task:{name:"Text Generation"}};
function fake({key=fixtureKey,model=fixtureModel,cost=0,failGemini=false,rawError=false}={}){
 const calls=[];
 const request=async (url,opts)=>{
  calls.push({url,...opts});
  assert.equal(opts.redirect,"error");
  assert.ok(opts.signal instanceof AbortSignal);
  if(url.includes("/models?pageSize")){
   assert.equal(opts.headers["x-goog-api-key"],"gem-secret");
   if(rawError)throw Error("gem-secret");
   if(failGemini)return {ok:false,status:403};
   return Response.json({models:[gemModel]});
  }
  if(url.endsWith("/key"))return Response.json({data:key});
  if(url.endsWith("/models"))return Response.json({data:[model]});
  if(url.includes("/models/search"))return Response.json({success:true,result:[cfModel]});
  assert.equal(opts.method,"POST");
  const body=JSON.parse(opts.body);
  if(url.includes("chat/completions")){
   assert.equal(body.model,model.id);
   assert.deepEqual(body.provider.max_price,{prompt:0,completion:0,request:0,image:0});
   assert.equal(body.provider.allow_fallbacks,false);
   assert.equal(body.max_tokens,256);
   return Response.json({choices:[{message:{content:"OWL_OK"}}],usage:{cost}});
  }
  if(url.includes("generateContent"))return Response.json({candidates:[{content:{parts:[{text:"OWL_OK"}]}}]});
  if(url.includes("/ai/run/"))return Response.json({success:true,result:{response:"OWL_OK"}});
  assert.fail("unexpected URL");
 };
 return {calls,request};
}
test("no network in production, local or ordinary CI",async()=>{
 for(const settings of [{...env,VERCEL_ENV:"production"},{...env,VERCEL:"0"},{}]){
  const r=await probeCloud({env:settings,live:true,request:()=>assert.fail()});
  assert.equal(r.status,"skipped");
 }
});
test("metadata is read-only and does not activate paid providers",async()=>{
 const f=fake();
 const r=await probeCloud({env,request:f.request,now});
 assert.equal(r.status,"passed");
 assert.equal(f.calls.length,4);
 assert.ok(f.calls.every(c=>c.method==="GET"));
 assert.ok(r.providers.every(p=>p.generation==="not_requested"));
});
test("live test permits one verified free OpenRouter request, other accounts blocked",async()=>{
 const f=fake();
 const r=await probeCloud({env,request:f.request,live:true,now});
 assert.equal(r.status,"partial");
 assert.equal(r.providers[0].generation,"blocked_free_plan_unverified");
 assert.equal(r.providers[1].generation,"passed");
 assert.equal(r.providers[1].cost,"zero_reported");
 assert.equal(r.providers[2].generation,"blocked_free_plan_unverified");
 assert.equal(f.calls.filter(c=>c.method==="POST").length,1);
 assert.doesNotMatch(JSON.stringify(r),/secret|OWL_OK/);
});
test("paid key, missing quota, and nonzero tariffs block generation before POST",async()=>{
 for(const config of [{key:{...fixtureKey,is_free_tier:false}},{key:{is_free_tier:true}},{key:{is_free_tier:true,free_model_daily_requests:{remaining:0}}},{model:{...fixtureModel,pricing:{prompt:"0",completion:"0.1"}}},{model:{...fixtureModel,pricing:{prompt:"0",completion:"0",request:"0.1"}}}]){
  const f=fake(config);
  const r=await probeCloud({env,request:f.request,live:true,now});
  assert.match(r.providers[1].generation,/^blocked_/);
  assert.ok(f.calls.every(c=>c.method==="GET"));
 }
});
test("unexpected cost rejects result; no retry and no fallback",async()=>{
 const f=fake({cost:0.01});
 const r=await probeCloud({env,request:f.request,live:true,now});
 assert.equal(r.providers[1].generation,"failed");
 assert.equal(f.calls.filter(c=>c.method==="POST").length,1);
});
test("Gemini and Cloudflare require exact unexpired operator free-plan attestations",async()=>{
 const common={verifiedFree:true,billingDisabled:true,capability:"text",expiresAt:2000};
 const approvals=[{...common,id:"gemini-flash",provider:"gemini",model:"gemini-2.5-flash"},{...common,id:"workers-ai",provider:"cloudflare",model:cfModel.name}];
 for(const [expiry,expected] of [[2000,"passed"],[1000,"blocked_free_plan_unverified"]]){
  const f=fake();
  const r=await probeCloud({env:{...env,OWL_CORE_FREE_APPROVALS:JSON.stringify(approvals.map(a=>({...a,expiresAt:expiry})))},request:f.request,live:true,now});
  assert.equal(r.providers[0].generation,expected);
  assert.equal(r.providers[2].generation,expected);
 }
});
test("errors sanitized; other probes continue",async()=>{
 for(const [config,reason] of [[{failGemini:true},"http_403"],[{rawError:true},"network_error"]]){
  const f=fake(config);
  const r=await probeCloud({env,request:f.request,now});
  assert.equal(r.providers[0].reason,reason);
  assert.equal(r.providers[1].connection,"passed");
  assert.doesNotMatch(JSON.stringify(r),/secret/);
 }
});
test("direct provider rejects expired, uncatalogued and paid policy before network",async()=>{
 const common={id:"gpt-oss-120b",provider:"openrouter",model:fixtureModel.id,verifiedFree:true,billingDisabled:true,capability:"text",expiresAt:2000};
 for(const p of [{...common,expiresAt:1000},{...common,model:"other/model:free"},{...common,model:"openai/gpt-oss-120b"}]) {
  await assert.rejects(generateFree({provider:p.provider,model:p.model,prompt:"hello",policy:p,env,now,request:()=>assert.fail()}),/Free policy/);
 }
});

test("verified Qwen free model is permitted without paid fallback when GPT is absent",async()=>{
 const model={...fixtureModel,id:"qwen/qwen3-coder:free"};
 const f=fake({model});
 const r=await probeCloud({env,request:f.request,live:true,now});
 assert.equal(r.providers[1].generation,"passed");
 assert.equal(r.providers[1].model,model.id);
 assert.equal(f.calls.filter(c=>c.method==="POST").length,1);
});
test("other model family is not silently approved",async()=>{
 const f=fake({model:{...fixtureModel,id:"unlisted/model:free"}});
 const r=await probeCloud({env,request:f.request,live:true,now});
 assert.equal(r.providers[1].generation,"blocked_model_unavailable");
 assert.ok(f.calls.every(c=>c.method==="GET"));
});

test("official free-only router is a zero-cost fallback, never arbitrary paid models",async()=>{
 const model={...fixtureModel,id:"openrouter/free"};
 const f=fake({model});
 const r=await probeCloud({env,request:f.request,live:true,now});
 assert.equal(r.providers[1].generation,"passed");
 assert.equal(r.providers[1].model,model.id);
 assert.equal(f.calls.filter(c=>c.method==="POST").length,1);
});
