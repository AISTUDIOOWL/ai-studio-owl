// Run with Node 22.18+ or 24 from the repository root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseReleaseFeed } from "../src/world-owl-feed.ts";

// The feed that is committed to the repository must pass the strict parser.
const committed = JSON.parse(readFileSync(new URL("../public/data/owl-test.json", import.meta.url), "utf8"));
const parsed = parseReleaseFeed(committed, "test");
assert.ok(parsed, "committed owl-test.json must be valid");
assert.equal(parsed.version, "0.9.20");
assert.equal(parseReleaseFeed(committed, "release"), null, "a test feed must not validate as a release feed");

const mutate = (fn) => {
  const body = JSON.parse(committed.body);
  fn(body);
  return { body: JSON.stringify(body), sig: committed.sig };
};
assert.equal(parseReleaseFeed({ body: committed.body }, "test"), null, "missing sig");
assert.equal(parseReleaseFeed(null, "test"), null);
assert.equal(parseReleaseFeed({ body: "not json", sig: "x" }, "test"), null);
assert.equal(parseReleaseFeed(mutate(b => { b.windows.url = "https://evil.example/WorldOwl.exe"; }), "test"), null, "foreign url");
assert.equal(parseReleaseFeed(mutate(b => { b.android.sha256 = "ABC"; }), "test"), null, "bad sha256");
assert.equal(parseReleaseFeed(mutate(b => { b.launcher.code = 13; }), "test"), null, "code mismatch");
assert.equal(parseReleaseFeed(mutate(b => { delete b.launcher; }), "test"), null, "missing asset");
assert.equal(parseReleaseFeed(mutate(b => { b.game = "other"; }), "test"), null, "wrong game");
console.log("World Owl feed parser tests passed");
