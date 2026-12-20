// Run on the operator's own trusted terminal. Never paste the generated token into chat or GitHub.
import {newAccessKey,hashAccessKey,runtimeProjects} from "./runtime-auth.mjs";
const id=process.argv[2];
if(!id||!/^[a-z0-9_-]{1,64}$/.test(id)){console.error("Usage: node owl-intelligence-core/create-access-key.mjs <pseudonymous-id>");process.exitCode=1}
else{
 const key=newAccessKey();
 console.log("Private beta token (store securely; never commit): "+key);
 console.log("Server-side allowlist entry: "+JSON.stringify({id,sha256:hashAccessKey(key),projects:runtimeProjects,expiresAt:Date.now()+7*86400000}));
}
