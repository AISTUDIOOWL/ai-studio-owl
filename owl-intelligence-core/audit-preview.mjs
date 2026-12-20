// Temporary preview-only dependency diagnostics; no cloud inference.
import {spawnSync} from "node:child_process";
if(process.env.VERCEL_ENV==="preview"){
  const r=spawnSync("npm",["audit","--json"],{encoding:"utf8",timeout:30000,maxBuffer:2000000});
  try {const d=JSON.parse(r.stdout);const entries=Object.entries(d.vulnerabilities??{}).map(([name,v])=>({name,severity:v.severity,range:v.range,direct:v.isDirect,fixAvailable:v.fixAvailable,advisories:v.via.filter(x=>typeof x==="object").map(x=>({title:x.title,url:x.url,severity:x.severity}))}));console.log("OWL_006H_DEPENDENCY_AUDIT "+JSON.stringify({metadata:d.metadata?.vulnerabilities,entries}));} catch {console.log("OWL_006H_DEPENDENCY_AUDIT unavailable");}
}
