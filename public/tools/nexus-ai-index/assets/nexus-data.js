/* AI Studio Owl // Nexus AI Index — base de dados normalizada e validada (v2026.12.09-AAA.2)
 * Todos os itens passam por normalize(): campos obrigatórios nunca ficam undefined,
 * scores são limitados a 0–100, contexto vira número (ctxK), preços viram estrutura (pricing),
 * nomes duplicados dentro de um TOP são desambiguados e modelos repetidos entre TOPs compartilham os mesmos scores (ref).
 * Itens com est:true são linhas sintéticas/estimadas de preenchimento — revise antes de publicar como dado oficial. */
(function () {
  "use strict";

  const PROVIDERS = [
    { name: "Anthropic", badge: "Claude" },
    { name: "OpenAI", badge: "GPT / Sora" },
    { name: "Google DeepMind", badge: "Gemini / Veo" },
    { name: "DeepSeek", badge: "DeepSeek" },
    { name: "Alibaba Qwen", badge: "Qwen" },
    { name: "Moonshot AI", badge: "Kimi" },
    { name: "Meta AI", badge: "Llama" },
    { name: "Midjourney", badge: "MJ" },
    { name: "Black Forest Labs", badge: "FLUX" },
    { name: "ByteDance Seed", badge: "Seed / Kling" },
    { name: "Tripo3D / Meshy", badge: "3D Mesh" },
    { name: "Mistral AI", badge: "Mistral" },
    { name: "xAI", badge: "Grok" },
    { name: "Cohere / Nvidia", badge: "Enterprise" },
    { name: "Runway / Luma", badge: "Motion" }
  ];

  const FREE_TIERS = ["free_unlimited", "freemium_daily", "free_credits", "paid_only"];

  // Modelos que aparecem em mais de um TOP compartilham a mesma identidade e os mesmos scores.
  const REF_BY_NAME = {
    "DeepSeek V4.1 Flash": "deepseek-v41-flash",
    "Llama 4 Behemoth": "llama-4-behemoth",
    "Llama 4 Behemoth Open": "llama-4-behemoth",
    "Qwen3 Coder 480B": "qwen3-coder-480b",
    "Qwen3 Coder 480B (MoE)": "qwen3-coder-480b",
    "Wan 3.0 Open Video": "wan-3-video",
    "Wan 3.0 14B Video Open": "wan-3-video"
  };

  function seeded(n) {
    const x = Math.sin(n * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  }
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const r1d = (v) => Math.round(v * 10) / 10;

  function quotaFor(code, a, b, c, d) {
    return {
      free_unlimited: `Acesso livre / Open-Weight • ${Math.round(500 + a * 2500)} req/dia API`,
      freemium_daily: `${Math.round(20 + b * 180)} msgs/dia • ${Math.round(100 + c * 900)}K tokens/dia`,
      free_credits: `${Math.round(50 + d * 250)} créditos iniciais grátis ao cadastrar`,
      paid_only: "Apenas plano pago ou cobrança por uso (API)"
    }[code];
  }

  /* ---------- TOP 100 GERAL ----------
   * Ordem das colunas numéricas: [geral, imagem, vídeo, código, popular] (corrigido: antes eram lidas como img,vid,code,pop,general). */
  const flagship = [
    ["Claude Fable 5.2", "Anthropic", "geral", "freemium_daily", "40 msgs/5h (Web) • API paga", "400K", "$20/mês • $3/$15 /1M", 98.6, 86.2, 84.5, 99.1, 97.4],
    ["GPT-6.2 Astra", "OpenAI", "geral", "freemium_daily", "15 msgs/dia • 100K/dia API free", "1M+", "$20/mês • $2.50/$12 /1M", 98.4, 91.0, 92.8, 97.6, 98.9],
    ["Gemini 4 Neon", "Google DeepMind", "geral", "freemium_daily", "1.500 req/dia AI Studio • 2M ctx", "2M", "$19.99/mês • $1.25/$5 /1M", 98.2, 93.4, 95.2, 96.4, 98.5],
    ["DeepSeek V4.1 Flash", "DeepSeek", "geral", "free_unlimited", "Chat Web ilimitado • 5M tokens/dia", "256K", "API ~$0.14/$0.55 /1M", 97.5, 78.0, 76.5, 97.8, 96.2],
    ["Kimi K3.1 Pro", "Moonshot AI", "geral", "freemium_daily", "300 req/dia • 2M janela gratuita", "2M", "$15/mês • $0.80/$3.20 /1M", 97.2, 81.4, 80.2, 95.6, 94.1],
    ["Llama 4 Behemoth", "Meta AI", "geral", "free_unlimited", "100% Open-Weight (Apache/Llama)", "1M+", "Grátis (Self-host) • $0.60/1M", 96.8, 84.0, 82.0, 95.2, 95.8],
    ["Claude Sonnet 5.5 Code", "Anthropic", "programacao", "freemium_daily", "25 msgs/dia • 500K tokens/dia", "400K", "$20/mês • $3/$15 /1M", 97.9, 82.5, 79.0, 99.6, 97.0],
    ["Qwen3 Coder 480B", "Alibaba Qwen", "programacao", "free_unlimited", "Open-Weight + 2.000 req/dia API", "256K", "Grátis / $0.40/$1.60 /1M", 95.6, 74.0, 72.0, 98.8, 92.5],
    ["GPT Image 2.6 Sunburst", "OpenAI", "imagem", "freemium_daily", "10 imagens/dia no plano gratuito", "128K", "$20/mês • $0.04/img", 93.4, 99.2, 85.0, 86.0, 96.7],
    ["Midjourney V8.2", "Midjourney", "imagem", "paid_only", "Sem camada gratuita fixa", "64K", "$10–$60/mês (Fast/Relax)", 91.8, 99.5, 80.0, 74.0, 97.8],
    ["Nano Banana 3", "Google DeepMind", "imagem", "freemium_daily", "500 gerações/dia no AI Studio", "1M", "Grátis / $0.02/img API", 92.5, 98.1, 84.0, 82.5, 95.4],
    ["FLUX 3 Image Pro", "Black Forest Labs", "imagem", "free_credits", "100 créditos iniciais + FLUX Schnell", "128K", "Schnell Grátis • Pro $0.03/img", 92.0, 98.7, 81.0, 80.0, 94.3],
    ["Google Gemini Omni Flash Video", "Google DeepMind", "video", "freemium_daily", "30 clipes curtos/dia preview", "2M", "$19.99/mês • $0.15/seg", 94.2, 90.0, 99.3, 85.0, 96.1],
    ["ByteDance Seedance 2.5", "ByteDance Seed", "video", "free_credits", "150 créditos iniciais de vídeo", "128K", "$12/mês • $0.12/seg", 91.5, 89.0, 98.8, 79.0, 93.2],
    ["Veo 3.1 Cinema", "Google DeepMind", "video", "free_credits", "200 créditos iniciais Vertex/AI", "2M", "$19.99/mês • $0.25/seg", 94.8, 92.5, 99.1, 84.0, 96.4],
    ["Kling 4.0 Motion", "ByteDance Seed", "video", "freemium_daily", "66 créditos/dia (~13s vídeo grátis)", "128K", "$8.99/mês • $0.10/seg", 90.8, 88.5, 98.4, 77.5, 94.8],
    ["Sora 2 Studio", "OpenAI", "video", "paid_only", "Incluído a partir do Plus/Pro", "256K", "$20–$200/mês", 93.6, 91.0, 98.0, 82.0, 96.9],
    ["Wan 3.0 Open Video", "Alibaba Qwen", "video", "free_unlimited", "Pesos abertos + 100 clipes/mês", "128K", "Grátis (Local) • $0.06/seg", 90.2, 86.0, 97.2, 81.0, 89.4],
    ["Cursor-Fast Agent", "Anysphere", "programacao", "free_credits", "2.000 completions + 50 slow reqs", "200K", "$20/mês Pro • $40/mês Ultra", 94.5, 72.0, 70.0, 98.5, 95.1],
    ["Windsurf Cascade v3", "Codeium", "programacao", "freemium_daily", "50 prompt credits/dia gratuitos", "200K", "$15/mês Pro", 93.8, 73.0, 71.0, 97.6, 92.0]
  ];

  const WORDS8 = ["Omni", "Turbo", "Pro", "Lite", "Vision", "Coder", "Ultra", "Edge"];
  const raw100 = [];
  for (let i = 0; i < 100; i++) {
    if (i < flagship.length) {
      const f = flagship[i];
      raw100.push({ name: f[0], provider: f[1], specialty: f[2], freeTier: f[3], freeQuota: f[4], context: f[5], paidPlan: f[6],
        general: f[7], img: f[8], vid: f[9], code: f[10], pop: f[11] });
      continue;
    }
    const p = PROVIDERS[i % PROVIDERS.length];
    const ft = FREE_TIERS[i % FREE_TIERS.length];
    const spec = ["geral", "programacao", "imagem", "video"][i % 4];
    const ctx = ["128K", "200K+", "1M+", "2M", "64K"][i % 5];
    const a = seeded(i + 11), b = seeded(i + 37), c = seeded(i + 71), d = seeded(i + 103);
    const base = clamp(95.5 - (i - 19) * 0.24 + (a - 0.5) * 3.5, 72.0, 96.5);
    const img = clamp(spec === "imagem" ? base + 5.5 : base - 7 + b * 14, 65, 98.8);
    const vid = clamp(spec === "video" ? base + 5.2 : base - 8.5 + c * 15, 62, 98.2);
    const code = clamp(spec === "programacao" ? base + 5.8 : base - 6 + d * 13, 66, 98.6);
    const pop = clamp(base - 2 + (seeded(i + 151) - 0.5) * 12, 64, 97.5);
    const price = {
      free_unlimited: i % 2 === 0 ? "Grátis (Open) • $0.35/1M" : "Grátis Web • $0.80/1M",
      freemium_daily: `$${10 + Math.floor(a * 20)}/mês • $${(0.5 + b * 2.5).toFixed(2)}/1M`,
      free_credits: `$${8 + Math.floor(c * 22)}/mês • $${(0.2 + d * 1.8).toFixed(2)}/1M`,
      paid_only: `$${15 + Math.floor(b * 45)}/mês • $${(1.5 + c * 8).toFixed(2)}/1M`
    }[ft];
    raw100.push({ est: true, name: `${p.badge} ${WORDS8[i % 8]} 2026.${(i % 9) + 1}`, provider: p.name, specialty: spec, freeTier: ft,
      freeQuota: quotaFor(ft, a, b, c, d), context: ctx, paidPlan: price,
      general: img * 0.2 + vid * 0.2 + code * 0.25 + pop * 0.15 + base * 0.2, img, vid, code, pop });
  }

  /* ---------- TOP 30 3D & GAMEDEV ---------- (colunas: img, vid, code, pop, general) */
  const gamedevItems = [
    ["Tripo3D v3.0 Mesh & Rig", "Tripo3D / Meshy", "free_credits", "GLB, FBX, OBJ, USDZ • Auto-Rig & PBR", "300 créditos iniciais + 60/mês grátis", "128K", "$15.90/mês • $0.08/asset", 97.8, 92.0, 88.5, 95.4, 96.9],
    ["Meshy 5 Pro Game Assets", "Tripo3D / Meshy", "freemium_daily", "FBX, GLB, STL • Textura 4K & Stylized", "200 créditos iniciais + 20/dia grátis", "64K", "$20/mês • $0.10/mesh", 96.4, 89.5, 86.0, 94.2, 95.1],
    ["Godot & Three.js Shader Copilot", "Alibaba Qwen", "free_unlimited", "GLSL, GDScript, Three.js, WGSL", "100% Gratuito • Sem limite de prompts", "256K", "Grátis • API $0.40/1M", 84.0, 78.0, 98.4, 91.0, 94.6],
    ["Luma Genie 3D World", "Runway / Luma", "freemium_daily", "GLB, Splats, MP4 • Cenários 3D", "30 gerações 3D/mês gratuitas", "128K", "$29.99/mês • $0.20/cena", 95.2, 94.6, 82.0, 92.8, 94.0],
    ["Rodin Gen-2 Topology", "Tripo3D / Meshy", "free_credits", "FBX, OBJ • Malha Limpa Quad/Tri", "100 créditos gratuitos na conta", "64K", "$19/mês • $0.15/modelo", 96.1, 85.0, 84.5, 89.5, 93.4],
    ["SpriteSheet & PixelForge AI", "Midjourney", "freemium_daily", "PNG Spritesheet, Atlas JSON, 2D", "40 spritesheets/dia no plano free", "64K", "$12/mês • $0.02/sprite", 95.8, 80.0, 87.0, 90.6, 92.2]
  ];
  const rawGame = [];
  for (let i = 0; i < 30; i++) {
    if (i < gamedevItems.length) {
      const g = gamedevItems[i];
      rawGame.push({ name: g[0], provider: g[1], specialty: "3d-gamedev", freeTier: g[2], metaCol1: g[3], freeQuota: g[4], context: g[5], paidPlan: g[6],
        img: g[7], vid: g[8], code: g[9], pop: g[10], general: g[11] });
      continue;
    }
    const p = PROVIDERS[i % PROVIDERS.length];
    const ft = FREE_TIERS[i % FREE_TIERS.length];
    const a = seeded(i + 301), b = seeded(i + 333);
    const fmt = ["GLB + PBR", "FBX + Rig", "Sprite + JSON", "Three.js + GLSL", "Voxel + OBJ"][i % 5];
    const base = clamp(91.8 - (i - 5) * 0.55 + (a - 0.5) * 4, 70, 93.5);
    rawGame.push({ est: true, name: `${p.badge} ${["MeshForge", "SpriteGen", "LevelCraft", "ShaderLab", "NPC-Brain"][i % 5]} 2026.${i + 1}`,
      provider: p.name, specialty: "3d-gamedev", freeTier: ft, metaCol1: `${fmt} • Web/Game`,
      freeQuota: ft === "free_unlimited" ? "Uso livre / Open-Weight" : ft === "freemium_daily" ? `${Math.round(15 + b * 85)} créditos/dia grátis`
        : ft === "free_credits" ? `${Math.round(50 + b * 250)} créditos iniciais grátis` : "Apenas plano pago ou cobrança por uso",
      context: "128K", paidPlan: ft === "free_unlimited" ? "Grátis (Self-host)" : `$${10 + Math.floor(a * 25)}/mês`,
      img: clamp(base + 3, 68, 97), vid: clamp(base - 2 + b * 8, 65, 95), code: clamp(base + 2, 70, 97), pop: clamp(base - 1, 66, 95), general: base });
  }

  /* ---------- TOP 25 OPEN-WEIGHT / LOCAL ---------- (colunas: img, vid, code, pop, general) */
  const localItems = [
    ["Qwen3 Coder 480B (MoE)", "Alibaba Qwen", "free_unlimited", "48GB+ VRAM (INT4) / Cloud API", "100% Open-Weight • Sem limite local", "256K", "Grátis Local • $0.40/1M API", 82.0, 74.0, 98.8, 93.0, 96.4],
    ["Llama 4 Behemoth Open", "Meta AI", "free_unlimited", "80GB VRAM (FP8) / 24GB (Q4)", "100% Open-Weight • Uso irrestrito", "1M+", "Grátis Local • $0.60/1M API", 86.0, 82.0, 95.2, 95.8, 96.1],
    ["DeepSeek V4.1 Distill 32B", "DeepSeek", "free_unlimited", "24GB VRAM (RTX 3090/4090 Q4)", "100% Open-Weight (MIT) • Local grátis", "128K", "Grátis Local • $0.14/1M API", 78.0, 72.0, 96.5, 94.5, 95.2],
    ["FLUX 3 Schnell Open", "Black Forest Labs", "free_unlimited", "12GB–16GB VRAM (FP8 / NF4)", "Apache 2.0 • Geração local ilimitada", "64K", "Grátis Local • $0.003/img", 97.6, 80.0, 75.0, 95.0, 94.0],
    ["Wan 3.0 14B Video Open", "Alibaba Qwen", "free_unlimited", "16GB–24GB VRAM • ComfyUI Ready", "100% Open-Weight • Vídeo local grátis", "128K", "Grátis Local • $0.06/seg", 88.0, 97.2, 76.0, 90.4, 92.8]
  ];
  const rawLocal = [];
  for (let i = 0; i < 25; i++) {
    if (i < localItems.length) {
      const l = localItems[i];
      rawLocal.push({ name: l[0], provider: l[1], specialty: "open-local", freeTier: l[2], metaCol1: l[3], freeQuota: l[4], licenseCol: "Apache 2.0 / Open",
        context: l[5], paidPlan: l[6], img: l[7], vid: l[8], code: l[9], pop: l[10], general: l[11] });
      continue;
    }
    const p = PROVIDERS[i % PROVIDERS.length];
    const a = seeded(i + 501);
    const vram = ["8GB VRAM (INT4)", "12GB VRAM (Q5_K_M)", "16GB VRAM (FP8)", "24GB VRAM (Q6_K)"][i % 4];
    const base = clamp(90.5 - (i - 4) * 0.65 + (a - 0.5) * 3.5, 69, 92);
    rawLocal.push({ est: true, name: `${p.badge} Local ${["7B", "14B", "27B", "70B-MoE"][i % 4]}`, provider: p.name, specialty: "open-local",
      freeTier: "free_unlimited", metaCol1: `${vram} • GGUF/AWQ`, freeQuota: "100% Grátis para rodar local / self-host",
      licenseCol: i % 2 === 0 ? "Apache 2.0" : "MIT / Open", context: "128K", paidPlan: "$0 Local • VPS GPU sob demanda",
      img: clamp(base - 4 + a * 10, 65, 95), vid: clamp(base - 6 + seeded(i + 520) * 11, 62, 94), code: clamp(base + 3, 68, 97), pop: clamp(base - 1, 65, 95), general: base });
  }

  /* ---------- TOP 25 CUSTO-BENEFÍCIO ---------- (colunas: img, vid, code, pop, general) */
  const costItems = [
    ["DeepSeek V4.1 Flash", "DeepSeek", "free_unlimited", "Web ilimitado + 5M tokens/dia grátis", "256K", "$0.14 in / $0.55 out /1M", 78.0, 76.5, 97.8, 96.2, 98.4],
    ["Gemini 4 Neon Flash", "Google DeepMind", "freemium_daily", "1.500 req/dia grátis + 2M contexto", "2M", "$0.15 in / $0.60 out /1M", 93.4, 95.2, 95.5, 98.5, 98.0],
    ["Qwen3 Coder & Chat Free", "Alibaba Qwen", "free_unlimited", "2.000 req/dia grátis + Open-Weight", "256K", "$0.20 in / $0.80 out /1M", 84.0, 78.0, 98.8, 92.5, 97.1],
    ["Kimi K3.1 LongCtx", "Moonshot AI", "freemium_daily", "300 req/dia + 2M janela grátis", "2M", "$0.80 in / $3.20 out /1M", 81.4, 80.2, 95.6, 94.1, 95.8],
    ["Nano Banana 3 Fast", "Google DeepMind", "freemium_daily", "500 imagens/dia grátis no AI Studio", "1M", "$0.02 / imagem", 98.1, 84.0, 82.5, 95.4, 95.3]
  ];
  const rawCost = [];
  for (let i = 0; i < 25; i++) {
    if (i < costItems.length) {
      const c = costItems[i];
      rawCost.push({ name: c[0], provider: c[1], specialty: "cost-benefit", freeTier: c[2], freeQuota: c[3], context: c[4], paidPlan: c[5], metaCol1: c[5],
        img: c[6], vid: c[7], code: c[8], pop: c[9], general: c[10] });
      continue;
    }
    const p = PROVIDERS[i % PROVIDERS.length];
    const ft = FREE_TIERS[i % 3];
    const a = seeded(i + 701);
    const base = clamp(93.8 - (i - 4) * 0.55 + (a - 0.5) * 3.5, 72, 95);
    const price = `$${(0.1 + a * 1.4).toFixed(2)} / 1M tokens`;
    rawCost.push({ est: true, name: `${p.badge} Value ${["Mini", "Flash", "Nano", "Eco"][i % 4]}`, provider: p.name, specialty: "cost-benefit", freeTier: ft,
      freeQuota: `${Math.round(50 + a * 950)} req/dia ou créditos grátis`, context: "128K", paidPlan: price, metaCol1: price,
      img: clamp(base - 3 + a * 10, 68, 96), vid: clamp(base - 4 + seeded(i + 730) * 10, 65, 95), code: clamp(base + 2, 70, 97), pop: clamp(base + 1, 68, 96), general: base });
  }

  /* ---------- Normalização ---------- */
  const issues = [];
  const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const num = (s) => parseFloat(String(s).replace(",", "."));

  function parseContext(label) {
    const m = String(label).match(/(\d+(?:[.,]\d+)?)\s*([KM])/i);
    if (!m) return 0;
    return Math.round(num(m[1]) * (m[2].toUpperCase() === "M" ? 1000 : 1));
  }

  function parsePricing(text) {
    const s = String(text);
    const out = { unit: "none", in: null, out: null, unitPrice: null, monthly: null, blended: null };
    const pair = s.match(/\$\s?(\d+(?:[.,]\d+)?)(?:\s*in)?\s*\/\s*\$\s?(\d+(?:[.,]\d+)?)(?:\s*out)?\s*\/\s*1M/i);
    const single = s.match(/\$\s?(\d+(?:[.,]\d+)?)\s*\/\s*1M/i);
    const per = s.match(/\$\s?(\d+(?:[.,]\d+)?)\s*\/\s*(img|imagem|seg|asset|mesh|modelo|cena|sprite)/i);
    if (pair) { out.unit = "1M"; out.in = num(pair[1]); out.out = num(pair[2]); }
    else if (single) { out.unit = "1M"; out.in = out.out = num(single[1]); }
    else if (per) { out.unit = /^(img|imagem)$/i.test(per[2]) ? "img" : /^seg$/i.test(per[2]) ? "seg" : "item"; out.unitPrice = num(per[1]); }
    const mo = s.match(/\$\s?(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*\$?\d+(?:[.,]\d+)?)?\s*\/\s*mês/i);
    if (mo) out.monthly = num(mo[1]);
    if (out.unit === "1M") out.blended = r1d((out.in * 3 + out.out) / 4 * 100) / 100;
    return out;
  }

  function normalize(it, topId, idx) {
    const t = FREE_TIERS.includes(it.freeTier) ? it.freeTier : (issues.push(`${topId}#${idx + 1}: freeTier inválido → paid_only`), "paid_only");
    const str = (v) => (typeof v === "string" && v.trim() ? v.trim() : "—");
    const sc = (v, fb) => (Number.isFinite(v) ? r1d(clamp(v, 0, 100)) : r1d(clamp(Number.isFinite(fb) ? fb : 0, 0, 100)));
    const general = sc(it.general, 0);
    const out = {
      id: `${topId}-${idx + 1}`, uid: REF_BY_NAME[it.name] || slug(`${it.name}-${it.provider}`), topId, est: !!it.est,
      name: str(it.name), provider: str(it.provider), specialty: str(it.specialty), freeTier: t, freeQuota: str(it.freeQuota),
      context: str(it.context), ctxK: parseContext(it.context), paidPlan: str(it.paidPlan),
      metaCol1: str(it.metaCol1 || ""), licenseCol: str(it.licenseCol || ""),
      general, img: sc(it.img, general), vid: sc(it.vid, general), code: sc(it.code, general), pop: sc(it.pop, general),
      pricing: parsePricing(it.paidPlan), vramGB: 0
    };
    const vm = String(it.metaCol1 || "").match(/(\d+)\s*GB/i);
    if (vm) out.vramGB = parseInt(vm[1], 10);
    if (!out.ctxK) issues.push(`${out.name}: contexto não numérico`);
    return out;
  }

  const canon = new Map();
  function buildTop(id, raw) {
    const seen = new Map();
    return raw.map((r, i) => {
      const n = normalize(r, id, i);
      const prev = canon.get(n.uid);
      if (prev) {
        ["img", "vid", "code", "pop", "general"].forEach((k) => { n[k] = prev[k]; });
        n.freeTier = prev.freeTier;
      } else if (REF_BY_NAME[r.name]) canon.set(n.uid, n);
      const c = (seen.get(n.name) || 0) + 1;
      seen.set(n.name, c);
      if (c > 1) { issues.push(`${id}: nome duplicado "${n.name}" desambiguado`); n.name = `${n.name} (${n.provider})`; }
      return Object.freeze(n);
    });
  }

  const tops = [
    { id: "general", label: "TOP 100 GERAL", subtitle: "Imagem • Vídeo • Programação • Popularidade • Geral", countLabel: "100 Modelos", items: buildTop("general", raw100) },
    { id: "gamedev", label: "TOP 30 3D & GAMEDEV", subtitle: "Mesh 3D, Rigging, Shaders, Sprites, Godot, Unity & Three.js", countLabel: "30 Modelos", items: buildTop("gamedev", rawGame) },
    { id: "local", label: "TOP 25 OPEN-WEIGHT / LOCAL", subtitle: "VRAM necessária, quantização (GGUF/FP8), licenças e self-host", countLabel: "25 Modelos", items: buildTop("local", rawLocal) },
    { id: "cost", label: "TOP 25 CUSTO-BENEFÍCIO", subtitle: "Cotas gratuitas generosas e menor custo por 1M de tokens", countLabel: "25 Modelos", items: buildTop("cost", rawCost) }
  ];
  tops.forEach((t) => { t.countLabel = `${t.items.length} Modelos`; Object.freeze(t); });

  window.OWL_NEXUS_DATA = Object.freeze({
    version: "2026.12.09-AAA.2",
    updatedAt: "09/12/2026",
    tops: Object.freeze(tops),
    audit: Object.freeze({ issues: Object.freeze(issues), total: tops.reduce((n, t) => n + t.items.length, 0) })
  });
})();
