import test from "node:test";
import assert from "node:assert/strict";
import {createGateway} from "./gateway.mjs";
const body={project:"owl-ai",prompt:"hello"};
test("unauthenticated requests never reach provider",async()=>{
 const gateway=createGateway({authenticate:async()=>null,reserveQuota:()=>assert.fail(),route:()=>assert.fail()});
 assert.equal((await gateway({body})).status,401);
});
test("quota denial prevents provider calls",async()=>{
 const gateway=createGateway({authenticate:async()=>({id:"test"}),reserveQuota:async()=>false,route:()=>assert.fail()});
 assert.equal((await gateway({body})).status,429);
});
test("premium rejected before quota reservation",async()=>{
 const gateway=createGateway({authenticate:async()=>({id:"test"}),reserveQuota:()=>assert.fail(),route:()=>assert.fail()});
 assert.equal((await gateway({body:{...body,mode:"premium"}})).status,400);
});
test("auto reserves three attempts",async()=>{
 const gateway=createGateway({authenticate:async()=>({id:"test"}),reserveQuota:async q=>{assert.equal(q.attempts,3);return true},route:async()=>({provider:"gemini",model:"test",output:"OK"})});
 assert.equal((await gateway({body})).status,200);
});
