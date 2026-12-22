// Strict parser for the public World Owl Survival feed (/data/owl-test.json, /data/owl-signed.json).
// The feed is an envelope { body: "<json string>", sig: "<signature>" }. This module validates the body
// only; it does NOT verify `sig`, because the signature format and public key are not documented here.
// Download links are accepted only when they point at this repository's release for the same version and build code.

export interface FeedAsset {
  version: string;
  code: number;
  bytes: number;
  sha256: string;
  url: string;
}

export interface ParsedFeed {
  version: string;
  code: number;
  notes: string;
  windows: FeedAsset;
  launcher: FeedAsset;
  android: FeedAsset;
}

export type FeedChannel = "test" | "release";

const RELEASE_ROOT = "https://github.com/AISTUDIOOWL/ai-studio-owl/releases/download/";
const FILES = { windows: "WorldOwl.exe", launcher: "OWL_Launcher.exe", android: "WorldOwl.apk" } as const;

function asset(raw: any, file: string, root: string, version: string, code: number): FeedAsset | null {
  if (!raw || typeof raw !== "object") return null;
  if (raw.url !== root + file || raw.version !== version || raw.code !== code) return null;
  if (!Number.isSafeInteger(raw.bytes) || raw.bytes < 1) return null;
  if (typeof raw.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(raw.sha256)) return null;
  return { version, code, bytes: raw.bytes, sha256: raw.sha256, url: raw.url };
}

/** Returns the validated feed, or null when anything is missing, malformed or points somewhere unexpected. */
export function parseReleaseFeed(envelope: unknown, channel: FeedChannel): ParsedFeed | null {
  try {
    const env = envelope as { body?: unknown; sig?: unknown } | null;
    if (!env || typeof env.body !== "string" || !env.sig) return null;
    const data = JSON.parse(env.body);
    if (!data || data.game !== "world-owl-survival" || data.schema !== 2) return null;
    const version = data.android?.version;
    const code = data.android?.code;
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) return null;
    if (!Number.isSafeInteger(code) || code < 1) return null;
    const root = RELEASE_ROOT + channel + "-" + version + "-" + code + "/";
    const windows = asset(data.windows, FILES.windows, root, version, code);
    const launcher = asset(data.launcher, FILES.launcher, root, version, code);
    const android = asset(data.android, FILES.android, root, version, code);
    if (!windows || !launcher || !android) return null;
    const notes = typeof data.android.notes === "string" ? data.android.notes.trim().slice(0, 240) : "";
    return { version, code, notes, windows, launcher, android };
  } catch {
    return null;
  }
}
