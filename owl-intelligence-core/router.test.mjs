import test from "node:test";
import assert from "node:assert/strict";
import {createRouter} from "./router.mjs";
import {verifiedRegistry} from "./catalog.mjs";
const approval={id:"gpt-oss-120b",provider:"openrouter",model:"openai/gpt-oss-120b:free",verifiedFree:true,billingDisabled:true,capability:"text",expiresAt:2000};
const req={project:"owl-ai",prompt:"Hello"};
test("empty registry never invokes provider",async()=>{
 const route=createRouter({generate:()=>assert.fail("unexpected request")});
 await assert.rejects(route(req),/No verified/);
});
test("premium and paused game rejected",async()=>{
 const route=createRouter();
 await assert.rejects(route({...req,mode:"premium"}),/Premium disabled/);
 await assert.rejects(route({...req,project:"owl-gridbreakers"}),/Project unavailable/);
});
test("expired and paid approvals rejected",()=>{
 assert.equal(verifiedRegistry([approval],2000).length,0);
 assert.equal(verifiedRegistry([{...approval,model:"openai/gpt-oss-120b"}],1000).length,0);
});
test("verified free approval routes only selected provider",async()=>{
 const route=createRouter({registry:verifiedRegistry([approval],1000),now:()=>1000,generate:async p=>({provider:p.provider,model:p.model,output:"OK"})});
 assert.equal((await route(req)).model,approval.model);
 await assert.rejects(route({...req,provider:"gemini"}),/No verified/);
});
test("provider failure does not leak error",async()=>{
 const route=createRouter({registry:verifiedRegistry([approval],1000),now:()=>1000,generate:async()=>{throw new Error("secret");}});
 await assert.rejects(route(req),/^Error: No verified free provider available$/);
});

test("approved policy expires after router initialization",async()=>{
 let now=1000;
 const route=createRouter({registry:[approval],now:()=>now,generate:()=>assert.fail("expired policy invoked")});
 now=2000;
 await assert.rejects(route(req),/No verified/);
});
test("catalog bypass denied even with free flags",async()=>{
 const route=createRouter({registry:[{...approval,model:"another/unknown:free"}],now:()=>1000,generate:()=>assert.fail()});
 await assert.rejects(route(req),/No verified/);
});
