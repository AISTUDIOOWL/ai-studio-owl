// Closed-beta bearer keys, individually scoped and expiring. Never accept a wallet address as authentication.
import {createHash,timingSafeEqual,randomBytes} from "node:crypto";
export const runtimeProjects=Object.freeze(["owl-ai","owl-image-analysis"]);
export const hashAccessKey=key=>createHash("sha256").update(key,"utf8").digest("hex");
export const validAccessKey=key=>typeof key==="string"&&/^owl_[A-Za-z0-9_-]{43}$/.test(key);
export function newAccessKey(){return "owl_"+randomBytes(32).toString("base64url")}
export function parseAccessKeys(raw,now=Date.now()){
 try {
  const entries=JSON.parse(raw||"[]");
  if(!Array.isArray(entries)||entries.length>100)return [];
  const valid=entries.filter(e=>e&&typeof e.id==="string"&&/^[a-z0-9_-]{1,64}$/.test(e.id)&&
   typeof e.sha256==="string"&&/^[a-f0-9]{64}$/.test(e.sha256)&&Number.isSafeInteger(e.expiresAt)&&e.expiresAt>now&&
   Array.isArray(e.projects)&&e.projects.length>0&&e.projects.every(p=>runtimeProjects.includes(p)));
  // Never allow ambiguous duplicated principals or credentials.
  if(new Set(valid.map(e=>e.id)).size!==valid.length||new Set(valid.map(e=>e.sha256)).size!==valid.length)return [];
  return valid.map(e=>Object.freeze({id:e.id,sha256:e.sha256,expiresAt:e.expiresAt,projects:Object.freeze([...new Set(e.projects)])}));
 } catch {return []}
}
export function authenticateAccess(authorization,entries,now=Date.now()){
 const token=typeof authorization==="string"&&authorization.startsWith("Bearer ")?authorization.slice(7):"";
 if(!validAccessKey(token))return null;
 const digest=Buffer.from(hashAccessKey(token),"hex");
 let found=null;
 for(const entry of entries){
  const expected=Buffer.from(entry.sha256,"hex");
  if(expected.length===digest.length&&timingSafeEqual(digest,expected)&&entry.expiresAt>now)found=entry;
 }
 return found?{id:found.id,projects:found.projects}:null;
}
