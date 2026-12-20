import test from "node:test";
import assert from "node:assert/strict";
import {cloudMetrics} from "../src/image-analysis/cloud-metrics.ts";
test("image cloud projection excludes raw media, timestamps, facial data and identifiers",()=>{
 const frame={t:123,duration:.04,light:.52,change:.2,cut:true,still:false,face:{landmarks:[1,2]},file:"secret.mp4",transcript:"private",count:4,jump:true};
 assert.deepEqual(cloudMetrics([frame,{...frame,t:124,light:.48,change:.4,cut:false,still:true}],true),{mediaType:"video",frames:2,durationSec:1.04,avgLightPct:50,avgChangePct:30,sceneCuts:1,stillFrames:1});
 assert.equal(cloudMetrics([frame],false).durationSec,0);
 assert.throws(()=>cloudMetrics([],true));
 assert.throws(()=>cloudMetrics([{...frame,light:NaN}],true));
});
