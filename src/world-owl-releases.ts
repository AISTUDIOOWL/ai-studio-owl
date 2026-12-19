// This file is shared by the Games catalogue and the public Godot update feed.
// Only the explicitly selected release fields may be included in the result.
export function releaseFeed(env: Record<string, string | undefined>) {
  function entry(platform: "APK" | "EXE") {
    const prefix = "VITE_OWL_" + platform + "_";
    const url = env[prefix + "URL"] || "";
    const sha256 = env[prefix + "SHA256"] || "";
    const version = env[prefix + "VERSION"] || "";
    const code = env[prefix + "CODE"] || "";
    const notes = (env[prefix + "NOTES"] || "").trim().slice(0, 240);
    if (!url && !sha256 && !version && !code) return null;
    const trusted = /^https:\/\/(?:github\.com\/AISTUDIOOWL\/(?:ai-studio-owl|ai-world-owl)\/releases\/download\/[A-Za-z0-9][A-Za-z0-9._-]*|aistudioowl\.vercel\.app\/downloads)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(apk|exe)$/;
    if (url.length > 512 || trusted.exec(url)?.[1] !== platform.toLowerCase() ||
        !/^[a-fA-F0-9]{64}$/.test(sha256) || !/^[1-9][0-9]{0,9}$/.test(code) ||
        Number(code) > 2100000000 || !/^[0-9]{1,5}\.[0-9]{1,5}\.[0-9]{1,5}$/.test(version)) {
      return null;
    }
    return { version, code: Number(code), notes, url, sha256: sha256.toLowerCase() };
  }
  return { schema: 1, game: "world-owl-survival", android: entry("APK"), windows: entry("EXE") };
}
