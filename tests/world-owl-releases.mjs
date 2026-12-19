// Run with Node 24 from the repository root.
import assert from "node:assert/strict";
import { releaseFeed } from "../src/world-owl-releases.ts";
const android = {
  VITE_OWL_APK_URL: "https://github.com/AISTUDIOOWL/ai-studio-owl/releases/download/v1/WorldOwl.apk",
  VITE_OWL_APK_SHA256: "a".repeat(64), VITE_OWL_APK_VERSION: "0.9.10", VITE_OWL_APK_CODE: "2"
};
const windows = {
  VITE_OWL_EXE_URL: "https://aistudioowl.vercel.app/downloads/WorldOwl.exe",
  VITE_OWL_EXE_SHA256: "b".repeat(64), VITE_OWL_EXE_VERSION: "1.0.0", VITE_OWL_EXE_CODE: "3"
};
assert.equal(releaseFeed({}).android,null);
assert.equal(releaseFeed(android).windows,null);
assert.equal(releaseFeed(windows).android,null);
const feed = releaseFeed({...android,...windows,SECRET_KEY:"never-expose"});
assert.equal(feed.android.code,2);
assert.equal(feed.windows.code,3);
assert.ok(!JSON.stringify(feed).includes("never-expose"));
for (const [key,value] of Object.entries({SHA256:"bad", VERSION:"1.x",CODE:"-1"}))
  assert.equal(releaseFeed({...android,["VITE_OWL_APK_"+key]:value}).android,null);
for (const url of ["https://evil.test/x.apk",windows.VITE_OWL_EXE_URL,"javascript:bad.apk",android.VITE_OWL_APK_URL+"?a=b",android.VITE_OWL_APK_URL.replace("AISTUDIOOWL","another")])
  assert.equal(releaseFeed({...android,VITE_OWL_APK_URL:url}).android,null);
console.log("World Owl release feed tests passed");
