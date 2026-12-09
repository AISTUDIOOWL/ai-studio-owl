import { defineConfig, loadEnv, type Plugin } from "vite";

/** Serves /api/owl-ai during `npm run dev` with the same handler Vercel uses in production. */
function owlAiDev(): Plugin {
  return {
    name: "owl-ai-dev-api",
    configureServer(server) {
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

/** Makes server-only settings from .env / .env.local (LLAMA_*, OWL_AI_*, CF_ACCESS_*) visible to /api/owl-ai in dev.
 *  They are copied to process.env only; Vite never exposes them to the browser (only VITE_* is public). */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (/^(LLAMA_|OWL_AI_|CF_ACCESS_)/.test(key) && process.env[key] === undefined) process.env[key] = value;
  }
  return { plugins: [owlAiDev()], build: { rollupOptions: { input: { home: "index.html", owlAi: "tools/owl-ai/index.html", creators: "influencers/index.html", games: "games/index.html", crypto: "crypto/index.html" } } } };
});
