import { readFileSync } from "node:fs";
import { releaseFeed } from "./src/world-owl-releases";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Serves /api/owl-ai during `npm run dev` with the same handler Vercel uses in production. */
function owlAiDev(): Plugin {
  return {
    name: "owl-ai-dev-api",
    configureServer(server) {
      server.middlewares.use("/api/owl-core", async (req, res) => {
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (Buffer.byteLength(raw,"utf8") > 4096) {
            res.statusCode=413;res.setHeader("Cache-Control","no-store");res.end('{"error":"body_too_large"}');return;
          }
        }
        (req as any).body=raw;
        try {
          const mod=await server.ssrLoadModule("/api/owl-core.js");
          await mod.default(req,res);
        } catch {
          if(!res.headersSent){res.statusCode=503;res.end('{"error":"runtime_unavailable"}');}
        }
      });
      server.middlewares.use("/api/owl-ai", async (req, res) => {
        let raw = "";
        for await (const chunk of req) raw += chunk;
        try { (req as any).body = raw ? JSON.parse(raw) : {}; } catch { (req as any).body = {}; }
        try {
          const mod = await server.ssrLoadModule("/api/owl-ai.js");
          await mod.default(req, res);
        } catch (err) {
          server.config.logger.error(String(err));
          if (!res.headersSent) { res.statusCode = 500; res.end(JSON.stringify({ error: "server" })); }
        }
      });
    },
  };
}

// Public Python sources only. The single-file bridge runs its own matching scripts
// from a temporary folder, leaving existing research installations intact.
function imageAnalysisResources(): Plugin {
  const root = "tools/owl-image-analysis/";
  const scripts = ["run_local.py", "adaptive.py"];
  const downloads = [...scripts, "owl_bridge.py"];
  const source = (name: string) => readFileSync(new URL("./scripts/owl-image-analysis/" + name, import.meta.url), "utf8");
  function read(name: string) {
    if (name !== "owl_bridge.py") return source(name);
    const bundle = Object.fromEntries(scripts.map(file => [file, source(file)]));
    return source(name).replace(/^BUNDLE = \{\}$/m, () => "BUNDLE = " + JSON.stringify(bundle));
  }
  const workerPolicy = "default-src 'self'; connect-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:";
  const protectWorkers = (req: any, res: any, next: () => void) => {
    if (/\/(tracker|neural)\.worker[-.]/.test(req.url || "")) res.setHeader("Content-Security-Policy", workerPolicy);
    next();
  };
  return {
    name: "owl-image-resources",
    configureServer(server) {
      server.middlewares.use(protectWorkers);
      for (const file of downloads) server.middlewares.use("/" + root + file, (_req, res) => {
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end(read(file));
      });
    },
    configurePreviewServer(server) { server.middlewares.use(protectWorkers); },
    generateBundle() {
      for (const file of downloads) this.emitFile({ type: "asset", fileName: root + file, source: read(file) });
    },
  };
}

/** Makes server-only settings from .env / .env.local (LLAMA_*, OWL_AI_*, CF_ACCESS_*) visible to /api/owl-ai in dev.
 *  They are copied to process.env only; Vite never exposes them to the browser (only VITE_* is public). */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (/^(LLAMA_|OWL_AI_|CF_ACCESS_|OWL_CORE_|GEMINI_API_KEY$|OPENROUTER_API_KEY$|CLOUDFLARE_ACCOUNT_ID$|CLOUDFLARE_API_TOKEN$)/.test(key) && process.env[key] === undefined) process.env[key] = value;
  }
  const feed = releaseFeed(env);
  const source = JSON.stringify(feed);
  const releases: Plugin = {
    name: "world-owl-releases",
    configureServer(server) {
      server.middlewares.use("/data/world-owl-releases.json", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(source);
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "data/world-owl-releases.json", source });
    },
  };
  return { define: { __OWL_RELEASES__: source }, plugins: [owlAiDev(), releases, imageAnalysisResources()], build: { rollupOptions: { input: { imageAnalysis: "tools/owl-image-analysis/index.html", home: "index.html", owlAi: "tools/owl-ai/index.html", creators: "influencers/index.html", games: "games/index.html", crypto: "crypto/index.html" } } } };
});
