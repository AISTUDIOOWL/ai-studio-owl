/* AI Studio Owl // Nexus AI Index — motor interativo v3 (OWL_AI TACTICAL HUD)
 * Sem innerHTML com dados sem escape · delegação de eventos (zero listeners recriados) · busca com debounce · paginação incremental */
(function () {
  "use strict";

  const TABS = [
    { id: "geral", label: "Geral", key: "general" },
    { id: "programacao", label: "Programação", key: "code" },
    { id: "imagem", label: "Imagem", key: "img" },
    { id: "video", label: "Vídeo", key: "vid" },
    { id: "popular", label: "Populares", key: "pop" }
  ];
  const AXES = [
    { key: "img", label: "Imagem" }, { key: "vid", label: "Vídeo" }, { key: "code", label: "Programação" },
    { key: "pop", label: "Populares" }, { key: "general", label: "Geral" }
  ];
  const TIERS = {
    free_unlimited: "🟢 Grátis / Open", freemium_daily: "🔵 Freemium Diário",
    free_credits: "🟡 Créditos Grátis", paid_only: "🔒 Pago / API"
  };
  const TIER_ORDER = { free_unlimited: 0, freemium_daily: 1, free_credits: 2, paid_only: 3 };
  const CTX = {
    all: { label: "Contexto: Todos", test: () => true },
    "64-128": { label: "64K–128K", test: (k) => k > 0 && k <= 128 },
    "200-400": { label: "200K–400K", test: (k) => k > 128 && k <= 512 },
    "1m": { label: "1M+ / 2M", test: (k) => k >= 1000 }
  };
  const VIEWS = ["table", "grid"];
  const PAGE = 60;
  const MAX_CMP = 3;
  const CMP_COLORS = ["#f5c542", "#38bdf8", "#c084fc"];
  const FAV_KEY = "owl-nexus-favs-v1";
  const PRESETS = [
    { id: "preset-eco", label: "Perfil Econômico / Flash", in: 0.25, out: 1.0 },
    { id: "preset-pro", label: "Perfil Frontier / Raciocínio", in: 2.5, out: 12.0 }
  ];

  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f1 = (n) => (Number.isFinite(n) ? n.toFixed(1) : "—");
  const money = (n) => (Number.isFinite(n) ? "$" + (n >= 100 ? n.toFixed(0) : n.toFixed(2)) : "—");
  const tierOf = (c) => (Object.prototype.hasOwnProperty.call(TIERS, c) ? c : "paid_only");
  const scoreOf = (it, key) => (Number.isFinite(it[key]) ? it[key] : Number.isFinite(it.general) ? it.general : 0);
  const reduceMotion = () => { try { return !window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return true; } };
  const DENSITY_KEY = "owl-nexus-density-v1";
  const loadDensity = () => { try { return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable"; } catch (_) { return "comfortable"; } };
  const logoSrc = new URL("nexus-logo.webp", document.currentScript && document.currentScript.src || document.baseURI).href;
  const clampScore = n => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
  const estimate = it => it && it.est ? " · est." : "";
  function debounce(fn, ms) { let t; const run = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; run.cancel = () => clearTimeout(t); return run; }

  function dataOk(d) {
    return !!d && Array.isArray(d.tops) && d.tops.length > 0 && d.tops.every((t) => t && typeof t.id === "string" && Array.isArray(t.items));
  }

  function parseParams(search, data) {
    const p = new URLSearchParams(search || "");
    if (!dataOk(data)) return { top: "general", tab: "geral", free: "all", provider: "all", ctx: "all", view: "table", embed: p.get("embed") === "1" };
    const pick = (v, allowed, fb) => (allowed.includes(v) ? v : fb);
    const top = pick(p.get("top"), data.tops.map((t) => t.id), data.tops[0].id);
    const def = data.tops.find((t) => t.id === top);
    const provs = new Set(def.items.map((i) => i.provider));
    const prov = p.get("provider");
    return {
      top, tab: pick(p.get("tab"), TABS.map((t) => t.id), "geral"),
      free: pick(p.get("free"), ["all"].concat(Object.keys(TIERS)), "all"),
      provider: prov && provs.has(prov) ? prov : "all",
      ctx: pick(p.get("ctx"), Object.keys(CTX), "all"),
      view: pick(p.get("view"), VIEWS, "table"), embed: p.get("embed") === "1"
    };
  }

  function loadFavs() {
    try {
      const a = JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
      return new Set(Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, 500) : []);
    } catch (e) { return new Set(); }
  }
  function saveFavs(set) { try { localStorage.setItem(FAV_KEY, JSON.stringify([...set])); } catch (e) { /* storage indisponível (iframe sandbox/privado) */ } }

  async function copyText(text) {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy"); ta.remove(); return ok;
    } catch (e) { return false; }
  }

  function download(name, mime, text) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  function csvCell(v) {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // evita injeção de fórmula no Excel/Sheets
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function renderFatal(container) {
    container.textContent = "";
    const box = document.createElement("div");
    box.className = "owl-fatal"; box.setAttribute("role", "alert");
    const h = document.createElement("strong"); h.textContent = "Base de dados indisponível";
    const p = document.createElement("p");
    p.textContent = "Não foi possível carregar window.OWL_NEXUS_DATA. Verifique se assets/nexus-data.js existe, é carregado antes de nexus-ai-index.js e não contém erros no console.";
    const b = document.createElement("button"); b.type = "button"; b.className = "owl-btn primary"; b.textContent = "Recarregar página";
    b.addEventListener("click", () => window.location.reload());
    box.append(h, p, b); container.appendChild(box);
  }

  function mount(selector, options) {
    options = options || {};
    const container = typeof selector === "string" ? document.querySelector(selector) : selector;
    if (!container) return null;
    const data = window.OWL_NEXUS_DATA;
    if (!dataOk(data)) { renderFatal(container); return null; }

    const init = parseParams(options.search != null ? options.search : window.location.search, data);
    if (init.embed || options.embed) document.body.classList.add("is-embed");
    container.classList.toggle("is-reduced-motion", reduceMotion());
    const brandName = String(options.brandName || "AI Studio Owl");
    const brandTag = String(options.brandTag || "OWL_AI // NEXUS INDEX");

    const byUid = new Map();
    data.tops.forEach((t) => t.items.forEach((i) => { if (!byUid.has(i.uid)) byUid.set(i.uid, i); }));

    const comparedEntries = new Map();
    const comparedItem = uid => comparedEntries.get(uid) || byUid.get(uid);
    const state = {
      topId: init.top, tabId: init.tab, free: init.free, provider: init.provider, ctx: init.ctx, view: init.view,
      query: "", favOnly: false, sort: { key: null, dir: "desc" }, limit: PAGE, drawer: null,
      compare: [], compareMode: "radar", density: loadDensity(), detail: null, favs: loadFavs(), inM: 5, outM: 2, calcA: "preset-eco", calcB: "preset-pro", embedBase: "", embedH: 920
    };

    container.innerHTML = `
      <a class="owl-skip" href="#owl-results">Ir para os resultados</a>
      <header class="nexus-header owl-brackets">
        <div class="nexus-identity"><img class="nexus-logo" src="${esc(logoSrc)}" alt="" width="76" height="80" decoding="async"><div>
          <div class="nexus-brand-row">
            <span class="nexus-badge-gold">${esc(brandTag)} · V3</span>
            <span class="owl-provider">Atualizado: ${esc(data.updatedAt || "—")}</span>
          </div>
          <h1 class="nexus-title"><span>Nexus AI Index</span></h1>
          <div class="nexus-studio">${esc(brandName)} / OWL_AI TACTICAL HUD</div>
          <p class="nexus-subtitle">Imagem, Vídeo, Programação, Populares, Geral, 3D/GameDev, Open-Weight Local e Custo-Benefício com cotas gratuitas e planos pagos.</p>
        </div></div>
        <div class="nexus-actions" role="group" aria-label="Ações">
          <button type="button" class="owl-btn" data-act="density" aria-pressed="false">Compacto</button>
          <button type="button" class="owl-btn" data-act="view" data-val="table" aria-pressed="false">📋 Tabela</button>
          <button type="button" class="owl-btn" data-act="view" data-val="grid" aria-pressed="false">🗂️ Cards</button>
          <button type="button" class="owl-btn" data-act="drawer" data-val="calc" aria-expanded="false">🧮 Calc. Tokens</button>
          <button type="button" class="owl-btn primary" data-act="drawer" data-val="embed" aria-expanded="false">🔌 Embed Site</button>
          <button type="button" class="owl-btn" data-act="export-json">⬇️ JSON</button>
          <button type="button" class="owl-btn" data-act="export-csv">⬇️ CSV</button>
        </div>
      </header>

      <section class="owl-hud" aria-label="Telemetria dos resultados filtrados">
        <div class="owl-hud-head">
          <span class="owl-sync"><i class="owl-pulse" aria-hidden="true"></i>OWL_AI // TELEMETRY SYNC</span>
          <span class="owl-hud-clock">FILTRO LOCAL · <time data-h="clock">--:--:--</time></span>
        </div>
        <div class="owl-hud-grid" aria-live="off">
          <div class="owl-hud-cell owl-brackets"><div class="owl-hud-label">Camada grátis / open</div><div class="owl-hud-val" data-h="free">0%</div><svg class="owl-donut" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" class="owl-donut-track"/><circle cx="24" cy="24" r="19" pathLength="100" class="owl-donut-value" data-h="freeRing" stroke-dasharray="0 100"/></svg><div class="owl-gauge"><i data-h="freeBar"></i></div><div class="owl-hud-sub" data-h="freeSub">—</div></div>
          <div class="owl-hud-cell owl-brackets"><div class="owl-hud-label">Média de score do filtro</div><div class="owl-hud-val" data-h="avg">0.0</div><svg class="owl-avg-chart" viewBox="0 0 100 30" aria-hidden="true"><path d="M0 29H100M0 15H100" class="owl-chart-grid"/><polyline data-h="avgSpark" points="" class="owl-chart-line"/></svg><div class="owl-gauge"><i data-h="avgBar"></i></div><div class="owl-hud-sub" data-h="avgSub">—</div></div>
          <div class="owl-hud-cell owl-brackets"><div class="owl-hud-label">Maior janela de contexto</div><div class="owl-hud-val" data-h="ctx">—</div><div class="owl-hud-sub" data-h="ctxSub">—</div><svg class="owl-mini-chart" viewBox="0 0 100 18" aria-hidden="true"><rect width="100" height="6" y="6" rx="2" class="owl-chart-track"/><rect data-h="ctxBar" width="0" height="6" y="6" rx="2" class="owl-chart-fill"/></svg></div>
          <div class="owl-hud-cell owl-brackets"><div class="owl-hud-label">Melhor custo-benefício</div><div class="owl-hud-val" data-h="val">—</div><div class="owl-hud-sub" data-h="valSub">—</div><svg class="owl-mini-chart" viewBox="0 0 100 18" aria-hidden="true"><rect width="100" height="6" y="6" rx="2" class="owl-chart-track"/><rect data-h="valBar" width="0" height="6" y="6" rx="2" class="owl-chart-fill"/></svg></div>
          <div class="owl-hud-cell owl-brackets"><div class="owl-hud-label">Favoritos salvos</div><div class="owl-hud-val" data-h="favs">0</div><div class="owl-hud-sub" data-h="favsSub">—</div><svg class="owl-mini-chart" viewBox="0 0 100 18" aria-hidden="true"><rect width="100" height="6" y="6" rx="2" class="owl-chart-track"/><rect data-h="favBar" width="0" height="6" y="6" rx="2" class="owl-chart-fill"/></svg></div>
        </div>
      <p class="owl-hud-note">Gráficos: proporção grátis, scores por posição (não temporal), contexto 1M+, índice custo-benefício e proporção de favoritos no filtro. Dados e preços não verificados em tempo real; registros est. são estimados/sintéticos.</p></section>

      <nav class="owl-top-switcher" aria-label="Seletor de Rankings TOP" id="owl-top-switcher"></nav>

      <section class="owl-panel" aria-label="Filtros">
        <div class="owl-tabs" id="owl-tabs" role="tablist" aria-label="Ordenar ranking por categoria"></div>
        <div class="owl-search-grid">
          <input type="search" id="owl-search" class="owl-input" autocomplete="off" aria-label="Buscar modelos" placeholder="Buscar modelo, provedor, VRAM, GLB, cota grátis ou preço…  ( / )" maxlength="120" />
          <select id="owl-free-select" class="owl-select" aria-label="Filtrar por gratuidade"></select>
          <select id="owl-provider-select" class="owl-select" aria-label="Filtrar por provedor"></select>
          <select id="owl-ctx-select" class="owl-select" aria-label="Filtrar por janela de contexto"></select>
          <div class="owl-sort-group">
            <select id="owl-sort-select" class="owl-select" aria-label="Ordenar por"></select>
            <button type="button" class="owl-btn" data-act="sort-dir" id="owl-sort-dir" aria-label="Inverter ordem">↓</button>
          </div>
          <button type="button" class="owl-btn" data-act="fav-only" id="owl-fav-btn" aria-pressed="false">★ Apenas favoritos</button>
          <button type="button" class="owl-btn" data-act="reset">♻️ Limpar filtros</button>
        </div>
        <div class="owl-quick" role="group" aria-label="Filtros rápidos"><span>ATALHOS DE FILTRO</span><button type="button" class="owl-btn" data-act="quick-free" data-val="free_unlimited" aria-pressed="false">100% Grátis / Open</button><button type="button" class="owl-btn" data-act="quick-free" data-val="freemium_daily" aria-pressed="false">Freemium diário</button><button type="button" class="owl-btn" data-act="quick-ctx" aria-pressed="false">Contexto 1M+</button></div>
        <div class="owl-meta-bar">
          <div role="status" aria-live="polite"><strong id="owl-result-count">0</strong> resultados • <span id="owl-top-caption"></span></div>
          <div class="owl-chips" id="owl-active-chips"></div>
        </div>
      </section>

      <section class="owl-drawer owl-hidden" id="owl-drawer" role="region" aria-label="Ferramentas"></section>
      <div id="owl-results" tabindex="-1" role="tabpanel" aria-labelledby="owl-tab-geral">
        <div class="owl-section-head"><span>RANKING / TOP 03</span><span>Scores da base · estimativas sinalizadas</span></div><section class="owl-podium" id="owl-podium" aria-label="Pódio"></section>
        <section class="owl-table-wrap" id="owl-table-wrap"></section>
        <section class="owl-grid-cards owl-hidden" id="owl-grid-wrap"></section>
        <div class="owl-more" id="owl-more"></div>
      </div>

      <div class="owl-dock owl-hidden" id="owl-dock" role="region" aria-label="Comparação rápida"></div>
      <div class="owl-modal owl-hidden" id="owl-modal" role="dialog" aria-modal="true" aria-labelledby="owl-cmp-title">
        <div class="owl-modal-card owl-brackets" id="owl-modal-card"></div>
      </div>
      <div class="owl-toast" id="owl-toast" role="status" aria-live="polite"></div>
    `;

    const $ = (s) => container.querySelector(s);
    const els = {
      tops: $("#owl-top-switcher"), tabs: $("#owl-tabs"), search: $("#owl-search"), free: $("#owl-free-select"), prov: $("#owl-provider-select"),
      ctx: $("#owl-ctx-select"), sort: $("#owl-sort-select"), sortDir: $("#owl-sort-dir"), fav: $("#owl-fav-btn"), count: $("#owl-result-count"),
      caption: $("#owl-top-caption"), chips: $("#owl-active-chips"), drawer: $("#owl-drawer"), podium: $("#owl-podium"), table: $("#owl-table-wrap"),
      grid: $("#owl-grid-wrap"), more: $("#owl-more"), results: $("#owl-results"), dock: $("#owl-dock"), modal: $("#owl-modal"),
      modalCard: $("#owl-modal-card"), toast: $("#owl-toast")
    };
    const hud = {};
    container.querySelectorAll("[data-h]").forEach((n) => { hud[n.dataset.h] = n; });

    /* ---------- helpers de estado ---------- */
    const getTop = () => data.tops.find((t) => t.id === state.topId) || data.tops[0];
    const getTab = () => TABS.find((t) => t.id === state.tabId) || TABS[0];
    const valueOf = (it, key) => {
      const b = it.pricing && it.pricing.blended;
      const eff = b == null ? (it.freeTier === "free_unlimited" ? 0 : null) : b;
      return eff == null ? null : scoreOf(it, key) / (1 + eff * 2);
    };
    const hayCache = new WeakMap();
    const hayOf = (it) => {
      let h = hayCache.get(it);
      if (!h) {
        h = [it.name, it.provider, it.specialty, it.freeQuota, it.paidPlan, it.context, it.metaCol1, it.licenseCol, TIERS[it.freeTier]].join(" ").toLowerCase();
        hayCache.set(it, h);
      }
      return h;
    };

    const SORTERS = {
      name: (a, b) => a.name.localeCompare(b.name, "pt-BR"),
      free: (a, b) => TIER_ORDER[tierOf(a.freeTier)] - TIER_ORDER[tierOf(b.freeTier)],
      ctx: (a, b) => a.ctxK - b.ctxK,
      price: (a, b) => (a.pricing.blended ?? Infinity) - (b.pricing.blended ?? Infinity),
      vram: (a, b) => a.vramGB - b.vramGB,
      meta: (a, b) => a.metaCol1.localeCompare(b.metaCol1, "pt-BR")
    };
    const DEFAULT_DIR = { score: "desc", ctx: "desc" };

    function computeView() {
      const top = getTop(), tab = getTab(), q = state.query.trim().toLowerCase(), bucket = CTX[state.ctx] || CTX.all;
      const ranked = top.items.filter((it) => {
        if (state.free !== "all" && it.freeTier !== state.free) return false;
        if (state.provider !== "all" && it.provider !== state.provider) return false;
        if (!bucket.test(it.ctxK)) return false;
        if (state.favOnly && !state.favs.has(it.uid)) return false;
        return !q || q.split(/\s+/).every((w) => hayOf(it).includes(w));
      }).sort((a, b) => scoreOf(b, tab.key) - scoreOf(a, tab.key) || a.name.localeCompare(b.name, "pt-BR"));
      const rankMap = new Map(ranked.map((it, i) => [it.id, i + 1]));
      let rows = ranked;
      const k = state.sort.key;
      if (k && k !== "rank") {
        const dir = state.sort.dir === "asc" ? 1 : -1;
        const cmp = k === "score" ? (a, b) => scoreOf(a, tab.key) - scoreOf(b, tab.key) : SORTERS[k];
        if (cmp) {
          rows = ranked.slice().sort((a, b) => {
            if (k === "price") { const an = a.pricing.blended == null, bn = b.pricing.blended == null; if (an !== bn) return an ? 1 : -1; }
            return cmp(a, b) * dir || rankMap.get(a.id) - rankMap.get(b.id);
          });
        }
      }
      const top3 = (arr, fn) => new Set(arr.slice().sort((a, b) => fn(b) - fn(a)).slice(0, 3).map((i) => i.id));
      const badges = {
        free: new Set(ranked.filter((i) => i.freeTier === "free_unlimited").slice(0, 3).map((i) => i.id)),
        pop: top3(ranked, (i) => i.pop),
        val: top3(ranked.filter((i) => valueOf(i, tab.key) != null), (i) => valueOf(i, tab.key))
      };
      return { top, tab, ranked, rows, rankMap, badges };
    }

    /* ---------- colunas ---------- */
    const flagsHtml = (it, v) => {
      const b = [];
      if (v.badges.free.has(it.id)) b.push('<span class="owl-flag f-free" title="Melhor entre os 100% grátis / open do filtro">⚡ Top Free</span>');
      if (v.badges.pop.has(it.id)) b.push('<span class="owl-flag f-pop" title="Entre os 3 mais populares do filtro">🔥 Mais Popular</span>');
      if (v.badges.val.has(it.id)) b.push('<span class="owl-flag f-val" title="Entre os 3 melhores em score por custo">💎 Melhor Custo</span>');
      return b.length ? `<div class="owl-flags">${b.join("")}</div>` : "";
    };
    const nameCell = (it, v) =>
      `<div class="owl-model-name"><button type="button" class="owl-model-link" data-act="details" data-uid="${esc(it.uid)}">${esc(it.name)}</button>${it.est ? ' <span class="owl-est" title="Linha estimada/sintética — confirme na fonte oficial">est.</span>' : ""}</div>` +
      `<div class="owl-provider">${esc(it.provider)}${state.topId === "general" ? " • " + esc(it.specialty.toUpperCase()) : ""}</div>` + flagsHtml(it, v);
    const freeCell = (it) => `<span class="owl-tier-badge ${tierOf(it.freeTier)}">${esc(TIERS[tierOf(it.freeTier)])}</span><div class="owl-provider">${esc(it.freeQuota)}</div>`;
    const priceTxt = (it) => {
      const p = it.pricing;
      return p.unit === "1M" ? (p.in === p.out ? `${money(p.in)} / 1M` : `${money(p.in)} in / ${money(p.out)} out · 1M`) : it.paidPlan;
    };
    function colsFor(topId) {
      const name = { label: "Modelo", sort: "name", cell: nameCell };
      const free = { label: "Gratuidade & Cota Grátis", sort: "free", cell: (it) => freeCell(it) };
      if (topId === "gamedev") return [
        { label: "Modelo / Ferramenta", sort: "name", cell: nameCell },
        { label: "Formatos & Motor", sort: "meta", cell: (it) => `<div>${esc(it.metaCol1)}</div><div class="owl-provider">Ctx: ${esc(it.context)}</div>` },
        free, { label: "Planos Pagos / Créditos", sort: "price", cell: (it) => `<div>${esc(it.paidPlan)}</div>` }];
      if (topId === "local") return [
        { label: "Modelo Open-Weight", sort: "name", cell: nameCell },
        { label: "VRAM & Quantização", sort: "vram", cell: (it) => `<div>${esc(it.metaCol1)}</div><div class="owl-provider">Ctx: ${esc(it.context)}</div>` },
        { label: "Licença & Cota Grátis", sort: "free", cell: (it) => `<span class="owl-tier-badge ${tierOf(it.freeTier)}">${esc(it.licenseCol !== "—" ? it.licenseCol : "Open-Weight")}</span><div class="owl-provider">${esc(it.freeQuota)}</div>` },
        { label: "Custo / Hospedagem", sort: "price", cell: (it) => `<div>${esc(it.paidPlan)}</div>` }];
      if (topId === "cost") return [
        name, { label: "Cota Grátis Generosa", sort: "free", cell: (it) => freeCell(it) },
        { label: "Preço / 1M Tokens", sort: "price", cell: (it) => `<div class="owl-model-name">${esc(priceTxt(it))}</div>${it.pricing.blended != null ? `<div class="owl-provider">mix 3:1 ≈ ${money(it.pricing.blended)}/1M</div>` : ""}` },
        { label: "Contexto & Planos", sort: "ctx", cell: (it) => `<div class="owl-provider">Ctx: ${esc(it.context)} • ${esc(it.paidPlan)}</div>` }];
      return [name, free,
        { label: "Contexto", sort: "ctx", cell: (it) => `<span class="owl-rank-pill">${esc(it.context)}</span>` },
        { label: "Planos Pagos / API", sort: "price", cell: (it) => `<div>${esc(it.paidPlan)}</div>` }];
    }

    const scoreBar = (n) => `<div class="owl-bar" role="presentation"><i style="width:${clampScore(n)}%"></i></div>`;
    const metrics = (it) => `IMG ${f1(it.img)} • VID ${f1(it.vid)} • COD ${f1(it.code)} • POP ${f1(it.pop)}`;
    function actHtml(it) {
      const fav = state.favs.has(it.uid), on = state.compare.includes(it.uid), full = state.compare.length >= MAX_CMP && !on;
      return `<button type="button" class="owl-star${fav ? " is-on" : ""}" data-act="star" data-uid="${esc(it.uid)}" aria-pressed="${fav}" aria-label="${fav ? "Remover dos favoritos" : "Favoritar"}: ${esc(it.name)}" title="${fav ? "Remover dos favoritos" : "Favoritar"}">${fav ? "★" : "☆"}</button>` +
        `<label class="owl-cmp${on ? " is-on" : ""}" title="${full ? "Limite de 3 modelos atingido" : "Comparar (máx. 3)"}"><input type="checkbox" data-act="cmp" data-uid="${esc(it.uid)}" aria-label="Comparar ${esc(it.name)}"${on ? " checked" : ""}${full ? " disabled" : ""}><span class="owl-cmp-t">Comparar</span></label>`;
    }
    function rowHtml(it, v, cols) {
      const sc = scoreOf(it, v.tab.key), on = state.compare.includes(it.uid);
      return `<tr class="${on ? "is-selected" : ""}" data-uid="${esc(it.uid)}"><td class="owl-td-act" data-label="Ações">${actHtml(it)}</td>` +
        `<td data-label="#"><span class="owl-rank-pill">#${v.rankMap.get(it.id)}</span></td>` +
        cols.map((c) => `<td data-label="${esc(c.label)}">${c.cell(it, v)}</td>`).join("") +
        `<td data-label="Score"><div class="owl-score-main">${f1(sc)}</div>${scoreBar(sc)}<div class="owl-mini-metrics">${metrics(it)}</div></td></tr>`;
    }
    function cardHtml(it, v) {
      const sc = scoreOf(it, v.tab.key), on = state.compare.includes(it.uid);
      return `<article class="owl-card owl-brackets${on ? " is-selected" : ""}" data-uid="${esc(it.uid)}">
        <div class="owl-card-top"><span class="owl-rank-pill">#${v.rankMap.get(it.id)} • ${esc(it.provider)}</span><span class="owl-score-main">${f1(sc)}</span></div>
        ${scoreBar(sc)}
        <h3 class="owl-card-title"><button type="button" class="owl-model-link" data-act="details" data-uid="${esc(it.uid)}">${esc(it.name)}</button>${it.est ? ' <span class="owl-est" title="Linha estimada/sintética">est.</span>' : ""}</h3>
        ${flagsHtml(it, v)}
        <span class="owl-tier-badge ${tierOf(it.freeTier)}">${esc(TIERS[tierOf(it.freeTier)])}</span>
        <p class="owl-card-p"><strong>Cota grátis:</strong> ${esc(it.freeQuota)}</p>
        <p class="owl-card-p"><strong>Contexto / extra:</strong> ${esc(it.context)}${it.metaCol1 !== "—" ? " • " + esc(it.metaCol1) : ""}</p>
        <p class="owl-card-p owl-card-pay"><strong>Pago / API:</strong> ${esc(it.paidPlan)}</p>
        <div class="owl-card-foot"><div class="owl-mini-metrics">${metrics(it)}</div><div class="owl-act">${actHtml(it)}</div></div>
      </article>`;
    }

    /* ---------- renderização ---------- */
    function populateSelect(sel, opts, value) {
      sel.textContent = "";
      opts.forEach(([v, l]) => { const o = document.createElement("option"); o.value = v; o.textContent = l; sel.appendChild(o); });
      sel.value = opts.some((o) => o[0] === value) ? value : opts[0][0];
    }
    function populateProviders() {
      const list = [...new Set(getTop().items.map((x) => x.provider))].sort((a, b) => a.localeCompare(b, "pt-BR"));
      if (state.provider !== "all" && !list.includes(state.provider)) state.provider = "all";
      populateSelect(els.prov, [["all", `Provedor: Todos (${list.length})`]].concat(list.map((p) => [p, p])), state.provider);
    }
    function populateSort() {
      const opts = [["rank", "Ordenar: Ranking"], ["name", "Nome"], ["free", "Gratuidade"], ["ctx", "Contexto"], ["price", "Preço / 1M"], ["score", "Score"]];
      if (state.topId === "local") opts.push(["vram", "VRAM"]);
      if (state.topId === "gamedev") opts.push(["meta", "Formatos"]);
      if (state.sort.key && !opts.some((o) => o[0] === state.sort.key)) state.sort = { key: null, dir: "desc" };
      populateSelect(els.sort, opts, state.sort.key || "rank");
    }
    function buildStatic() {
      els.tops.innerHTML = data.tops.map((t) => `<button type="button" class="owl-top-card owl-brackets" data-act="top" data-val="${esc(t.id)}" aria-pressed="false"><div class="owl-top-card-top"><span>${esc(t.label)}</span><span class="owl-top-card-count">${esc(t.countLabel)}</span></div><div class="owl-top-card-sub">${esc(t.subtitle)}</div></button>`).join("");
      els.tabs.innerHTML = TABS.map((t) => `<button type="button" role="tab" class="owl-tab" id="owl-tab-${t.id}" data-act="tab" data-val="${t.id}" aria-selected="false" aria-controls="owl-results" tabindex="-1">${esc(t.label)}</button>`).join("");
      populateSelect(els.free, [["all", "Gratuidade: Todas"], ["free_unlimited", "🟢 100% Grátis / Open-Weight"], ["freemium_daily", "🔵 Freemium c/ Limite Diário"], ["free_credits", "🟡 Créditos Grátis Iniciais"], ["paid_only", "🔒 Apenas Pago / API"]], state.free);
      populateSelect(els.ctx, Object.keys(CTX).map((k) => [k, k === "all" ? CTX.all.label : "Contexto: " + CTX[k].label]), state.ctx);
      populateProviders(); populateSort();
    }
    function syncControls() {
      container.classList.toggle("is-compact", state.density === "compact");
      const densityBtn = container.querySelector('[data-act="density"]');
      densityBtn.setAttribute("aria-pressed", String(state.density === "compact"));
      densityBtn.textContent = state.density === "compact" ? "Compacto: ativo" : "Confortável";
      els.results.setAttribute("aria-labelledby", "owl-tab-" + state.tabId);
      container.querySelectorAll('[data-act="quick-free"], [data-act="quick-ctx"]').forEach(b => { const on = b.dataset.act === "quick-ctx" ? state.ctx === "1m" : state.free === b.dataset.val; b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); });
      els.tops.querySelectorAll("[data-act=top]").forEach((b) => { const on = b.dataset.val === state.topId; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
      els.tabs.querySelectorAll("[data-act=tab]").forEach((b) => { const on = b.dataset.val === state.tabId; b.classList.toggle("active", on); b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; });
      container.querySelectorAll("[data-act=view]").forEach((b) => { const on = b.dataset.val === state.view; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
      container.querySelectorAll("[data-act=drawer]").forEach((b) => { const on = b.dataset.val === state.drawer; b.classList.toggle("active", on); b.setAttribute("aria-expanded", on); });
      els.fav.classList.toggle("active", state.favOnly); els.fav.setAttribute("aria-pressed", state.favOnly);
      els.fav.textContent = `★ Apenas favoritos (${state.favs.size})`;
      els.free.value = state.free; els.ctx.value = state.ctx; els.prov.value = state.provider;
      els.sort.value = state.sort.key || "rank";
      els.sortDir.textContent = (state.sort.key ? state.sort.dir : "desc") === "asc" ? "↑" : "↓";
      els.sortDir.setAttribute("aria-label", `Ordem ${(state.sort.key ? state.sort.dir : "desc") === "asc" ? "crescente" : "decrescente"} — inverter`);
    }
    function renderMeta(v) {
      els.count.textContent = v.ranked.length;
      els.caption.textContent = `${v.top.label} • Ranking por ${v.tab.label}`;
      const chips = [];
      if (state.query.trim()) chips.push(["q", `Busca: "${state.query.trim()}"`]);
      if (state.free !== "all") chips.push(["free", TIERS[state.free]]);
      if (state.provider !== "all") chips.push(["provider", `Provedor: ${state.provider}`]);
      if (state.ctx !== "all") chips.push(["ctx", `Contexto: ${CTX[state.ctx].label}`]);
      if (state.favOnly) chips.push(["fav", "★ Favoritos"]);
      els.chips.innerHTML = chips.map((c) => `<button type="button" class="owl-chip" data-act="chip" data-val="${c[0]}" aria-label="Remover filtro ${esc(c[1])}">${esc(c[1])} ✕</button>`).join("");
    }
    function renderHud(v) {
      const n = v.ranked.length, key = v.tab.key;
      const free = v.ranked.filter((i) => i.freeTier !== "paid_only").length, open = v.ranked.filter((i) => i.freeTier === "free_unlimited").length;
      const pct = n ? Math.round((free / n) * 100) : 0;
      const avg = n ? v.ranked.reduce((s, i) => s + scoreOf(i, key), 0) / n : 0;
      const maxCtx = v.ranked.reduce((m, i) => (!m || i.ctxK > m.ctxK ? i : m), null);
      const best = v.ranked.reduce((m, i) => { const x = valueOf(i, key); return x != null && (!m || x > m.x) ? { i, x } : m; }, null);
      hud.free.textContent = n ? pct + "%" : "—"; hud.freeBar.style.width = pct + "%";
      hud.freeSub.textContent = n ? `${free}/${n} com camada gratuita • ${open} 100% grátis/open` : "sem resultados";
      hud.avg.textContent = f1(avg); hud.avgBar.style.width = Math.min(100, avg) + "%"; hud.avgSub.textContent = `Score ${v.tab.label} · ${v.ranked.filter(i => i.est).length} est.`;
      hud.ctx.textContent = maxCtx && maxCtx.ctxK > 0 ? maxCtx.context : "—"; hud.ctxSub.textContent = maxCtx && maxCtx.ctxK > 0 ? maxCtx.name + estimate(maxCtx) : "sem contexto numérico";
      hud.freeRing.setAttribute("stroke-dasharray", `${pct} 100`);
      const sample = v.ranked.length > 24 ? Array.from({length:24}, (_,i) => v.ranked[Math.round(i*(n-1)/23)]) : v.ranked;
      hud.avgSpark.setAttribute("points", sample.map((it,i) => `${sample.length === 1 ? 50 : (100*i/(sample.length-1)).toFixed(2)},${(29 - clampScore(scoreOf(it,key))*0.28).toFixed(2)}`).join(" "));
      hud.ctxBar.setAttribute("width", String(n ? 100 * v.ranked.filter(i => i.ctxK >= 1000).length / n : 0));
      hud.ctxBar.parentElement.setAttribute("aria-label", "Proporção com contexto de pelo menos 1M");
      hud.valBar.setAttribute("width", String(best ? clampScore(best.x) : 0));
      hud.favBar.setAttribute("width", String(n ? 100*v.ranked.filter(i => state.favs.has(i.uid)).length/n : 0));
      hud.val.textContent = best ? (best.i.pricing.blended != null ? money(best.i.pricing.blended) + "/1M" : "Grátis") : "—";
      hud.valSub.textContent = best ? best.i.name + estimate(best.i) : "sem preço comparável";
      hud.favs.textContent = state.favs.size; hud.favsSub.textContent = `${v.ranked.filter(i => state.favs.has(i.uid)).length} no filtro · ${state.favs.size} salvos`;
      hud.clock.textContent = new Date().toTimeString().slice(0, 8);
      hud.avg.textContent = n ? f1(avg) : "—";
    }
    function renderPodium(v) {
      const medals = ["01 / LÍDER", "02 / FINALISTA", "03 / FINALISTA"];
      els.podium.classList.toggle("owl-hidden", !v.ranked.length);
      els.podium.innerHTML = v.ranked.slice(0, 3).map((it, i) => `<div class="owl-pod-card owl-brackets pos-${i + 1}"><div class="owl-pod-top"><span>${medals[i]} • ${esc(it.provider)}</span><span class="owl-pod-score">${f1(scoreOf(it, v.tab.key))}</span></div><div class="owl-pod-name"><button type="button" class="owl-model-link" data-act="details" data-uid="${esc(it.uid)}">${esc(it.name)}</button>${it.est ? ' <span class="owl-est">est.</span>' : ""}</div>${scoreBar(scoreOf(it, v.tab.key))}<div class="owl-pod-sub">${esc(TIERS[tierOf(it.freeTier)])} — ${esc(it.freeQuota)}</div><div class="owl-pod-sub">Planos/API: ${esc(it.paidPlan)}</div></div>`).join("");
    }
    function renderResults(v) {
      const rows = v.rows, shown = rows.slice(0, state.limit), isTable = state.view === "table";
      els.table.classList.toggle("owl-hidden", !isTable); els.grid.classList.toggle("owl-hidden", isTable);
      const empty = `<div class="owl-empty"><svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true"><circle cx="28" cy="28" r="18" fill="none" stroke="currentColor" stroke-width="2"/><path d="M41 41 55 55M20 28h16M28 20v16" stroke="currentColor" stroke-width="2"/></svg><strong>Nenhum modelo encontrado.</strong><p>Ajuste a busca ou os filtros${state.favOnly ? " (o filtro “Apenas favoritos” está ativo)" : ""}.</p><button type="button" class="owl-btn primary" data-act="reset">Limpar filtros</button></div>`;
      if (isTable) {
        const cols = colsFor(state.topId), sk = state.sort.key, dir = state.sort.dir;
        const th = (label, key) => {
          const act = key === sk || (key === "score" && !sk), d = key === "score" && !sk ? "desc" : dir;
          return `<th scope="col" aria-sort="${act ? (d === "asc" ? "ascending" : "descending") : "none"}"><button type="button" class="owl-th-btn${act ? " is-on" : ""}" data-act="sort" data-key="${key}">${esc(label)}<span aria-hidden="true">${act ? (d === "asc" ? "▲" : "▼") : "↕"}</span></button></th>`;
        };
        els.table.innerHTML = rows.length
          ? `<table class="owl-table"><caption class="sr-only">${esc(v.top.label)} — ranking por ${esc(v.tab.label)}, ${rows.length} resultados</caption><thead><tr><th scope="col"><span class="sr-only">Favoritar e comparar</span><span aria-hidden="true">★ ⚖</span></th>${th("#", "rank")}${cols.map((c) => th(c.label, c.sort)).join("")}${th("Score", "score")}</tr></thead><tbody>${shown.map((it) => rowHtml(it, v, cols)).join("")}</tbody></table>`
          : empty;
        els.grid.textContent = "";
      } else {
        els.grid.innerHTML = rows.length ? shown.map((it) => cardHtml(it, v)).join("") : empty;
        els.table.textContent = "";
      }
      const left = rows.length - shown.length;
      els.more.innerHTML = left > 0 ? `<button type="button" class="owl-btn" data-act="more">Mostrar mais ${Math.min(PAGE, left)} (${left} restantes)</button>` : "";
    }
    function renderDock() {
      const items = state.compare.map(comparedItem).filter(Boolean);
      els.dock.classList.toggle("owl-hidden", !items.length);
      if (!items.length) return;
      els.dock.innerHTML = `<span class="owl-dock-t">⚖ Comparação rápida ${items.length}/${MAX_CMP}</span>` +
        items.map((it, i) => `<span class="owl-dock-chip" style="--c:${CMP_COLORS[i]}"><i></i>${esc(it.name)}<button type="button" data-act="cmp-remove" data-uid="${esc(it.uid)}" aria-label="Remover ${esc(it.name)} da comparação">✕</button></span>`).join("") +
        `<button type="button" class="owl-btn primary" data-act="cmp-open"${items.length < 2 ? " disabled" : ""}>${items.length < 2 ? "Selecione ao menos 2" : "Abrir HUD comparativo"}</button><button type="button" class="owl-btn" data-act="cmp-clear">Limpar</button>`;
    }
    function syncRowStates() {
      container.querySelectorAll("input[data-act=cmp]").forEach((i) => {
        const on = state.compare.includes(i.dataset.uid);
        i.checked = on; i.disabled = state.compare.length >= MAX_CMP && !on;
        const row = i.closest("tr, article"); if (row) row.classList.toggle("is-selected", on);
        const lab = i.closest("label"); if (lab) { lab.classList.toggle("is-on", on); lab.title = i.disabled ? "Limite de 3 modelos atingido" : "Comparar (máx. 3)"; }
      });
      container.querySelectorAll("button[data-act=star]").forEach((b) => {
        const fav = state.favs.has(b.dataset.uid), it = byUid.get(b.dataset.uid);
        b.classList.toggle("is-on", fav); b.setAttribute("aria-pressed", fav); b.textContent = fav ? "★" : "☆";
        if (it) b.setAttribute("aria-label", `${fav ? "Remover dos favoritos" : "Favoritar"}: ${it.name}`);
      });
    }

    let view = null;
    function appendMore() {
      if (!view) return;
      const from = state.limit;
      state.limit += PAGE;
      const batch = view.rows.slice(from, state.limit);
      if (state.view === "table") {
        const body = els.table.querySelector("tbody"), cols = colsFor(state.topId);
        if (body) body.insertAdjacentHTML("beforeend", batch.map(it => rowHtml(it,view,cols)).join(""));
      } else els.grid.insertAdjacentHTML("beforeend", batch.map(it => cardHtml(it,view)).join(""));
      const left = Math.max(0, view.rows.length-state.limit), btn = els.more.querySelector("button");
      if (btn && left) btn.textContent = `Mostrar mais ${Math.min(PAGE,left)} (${left} restantes)`;
      else { els.more.textContent = ""; els.results.focus({preventScroll:true}); }
      toast(`${batch.length} modelos adicionais`);
    }
    function render() {
      view = computeView();
      syncControls(); renderMeta(view); renderHud(view); renderPodium(view); renderResults(view); renderDock();
      if (state.drawer === "embed") updateEmbedCode();
    }
    let raf = 0;
    const schedule = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    function toast(msg) {
      els.toast.textContent = msg; els.toast.classList.add("show");
      clearTimeout(toast.t); toast.t = setTimeout(() => els.toast.classList.remove("show"), 2400);
    }

    /* ---------- gavetas: calculadora e embed ---------- */
    function calcOptions() {
      const models = getTop().items.filter((i) => i.pricing.unit === "1M").sort((a, b) => a.pricing.blended - b.pricing.blended)
        .map((i) => ({ id: "m:" + i.uid, label: `${i.name}${estimate(i)} (${money(i.pricing.in)} in / ${money(i.pricing.out)} out)`, in: i.pricing.in, out: i.pricing.out }));
      return PRESETS.concat(models);
    }
    function updateCalc() {
      const opts = calcOptions(), find = (id, fb) => opts.find((o) => o.id === id) || fb;
      const a = find(state.calcA, PRESETS[0]), b = find(state.calcB, PRESETS[1]);
      const cost = (o) => state.inM * o.in + state.outM * o.out;
      const set = (k, t) => { const n = els.drawer.querySelector(`[data-c="${k}"]`); if (n) n.textContent = t; };
      set("a", `~${money(cost(a))} USD / mês`); set("b", `~${money(cost(b))} USD / mês`);
      set("diff", `Diferença: ${money(Math.abs(cost(a) - cost(b)))} / mês`);
    }
    const FALLBACK_BASE = "https://aistudioowl.vercel.app/tools/nexus-ai-index/";
    function sanitizeBase(v) {
      v = String(v || "").trim().split(/[?#]/)[0].replace(/[\s"'<>`\\]/g, "");
      return /^(https?:\/\/[^/]+|\.{1,2}\/|\/(?!\/))/i.test(v) && v.length > 2 ? v : FALLBACK_BASE;
    }
    function buildEmbed() {
      const q = new URLSearchParams({ embed: "1", top: state.topId, tab: state.tabId, free: state.free });
      if (state.provider !== "all") q.set("provider", state.provider);
      if (state.ctx !== "all") q.set("ctx", state.ctx);
      q.set("view", state.view);
      const h = Math.max(320, Math.min(3000, parseInt(state.embedH, 10) || 920));
      return `<iframe\n  src="${esc(sanitizeBase(state.embedBase))}?${q.toString().replace(/&/g, "&amp;")}"\n  title="${esc(brandName)} — Pesquisador Multi-TOP de IA"\n  width="100%"\n  height="${h}"\n  style="border:0;border-radius:14px;background:#07090e;"\n  loading="lazy"\n  allow="clipboard-write"\n></iframe>`;
    }
    function updateEmbedCode() { const c = els.drawer.querySelector("[data-c=code]"); if (c) c.textContent = buildEmbed(); }
    function openDrawer(name, keep) {
      state.drawer = !keep && state.drawer === name ? null : name;
      els.drawer.classList.toggle("owl-hidden", !state.drawer);
      if (!state.drawer) { els.drawer.textContent = ""; syncControls(); return; }
      if (name === "calc") {
        const opts = calcOptions();
        els.drawer.innerHTML = `<div class="owl-drawer-head"><strong>🧮 Estimador Mensal de Consumo de Tokens (API)</strong><button type="button" class="owl-btn" data-act="drawer-close">✕ Fechar</button></div>
          <div class="owl-calc-row">
            <label><span class="owl-provider">Milhões de tokens de entrada / mês</span><input type="number" min="0" max="1000000" step="1" class="owl-input" data-f="inM" value="${state.inM}"></label>
            <label><span class="owl-provider">Milhões de tokens de saída / mês</span><input type="number" min="0" max="1000000" step="1" class="owl-input" data-f="outM" value="${state.outM}"></label>
            <label><span class="owl-provider">Modelo A</span><select class="owl-select" data-f="calcA"></select></label>
            <label><span class="owl-provider">Modelo B</span><select class="owl-select" data-f="calcB"></select></label>
          </div>
          <div class="owl-calc-out"><div><div class="owl-provider">Custo A</div><div class="owl-score-main" data-c="a"></div></div><div><div class="owl-provider">Custo B</div><div class="owl-score-main" data-c="b"></div></div><div class="owl-provider" data-c="diff"></div></div>`;
        ["calcA", "calcB"].forEach((k) => populateSelect(els.drawer.querySelector(`[data-f=${k}]`), opts.map((o) => [o.id, o.label]), state[k]));
        updateCalc();
      } else {
        if (!state.embedBase) state.embedBase = /^https?:/i.test(location.protocol) ? location.origin + location.pathname : FALLBACK_BASE;
        els.drawer.innerHTML = `<div class="owl-drawer-head"><strong>🔌 Código para incorporar no seu site (${esc(state.topId.toUpperCase())})</strong><button type="button" class="owl-btn" data-act="drawer-close">✕ Fechar</button></div>
          <div class="owl-calc-row"><label><span class="owl-provider">URL do index.html no seu site</span><input type="text" class="owl-input" data-f="embedBase" value="${esc(state.embedBase)}" spellcheck="false"></label>
          <label><span class="owl-provider">Altura (px)</span><input type="number" min="320" max="3000" step="10" class="owl-input" data-f="embedH" value="${esc(state.embedH)}"></label></div>
          <p class="owl-provider">Inclui os filtros atuais: top, tab, free, provider, ctx e view.</p>
          <pre class="owl-code-box" id="owl-code-box"><code data-c="code"></code></pre>
          <div class="owl-embed-actions"><button type="button" class="owl-btn primary" data-act="copy-embed" id="owl-copy-btn">📋 Copiar Código Embed</button><span class="owl-provider" role="status" id="owl-copy-status"></span></div>`;
        updateEmbedCode();
      }
      syncControls();
      const first = !keep && els.drawer.querySelector("input, select"); if (first) first.focus();
    }
    async function copyEmbed(btn) {
      const ok = await copyText(buildEmbed());
      const box = $("#owl-code-box"), st = $("#owl-copy-status");
      btn.classList.toggle("is-ok", ok); btn.textContent = ok ? "✓ Código copiado!" : "⚠ Selecione e copie manualmente";
      if (st) st.textContent = ok ? "Código copiado para a área de transferência." : "Não foi possível copiar automaticamente.";
      if (box && ok) { box.classList.remove("is-flash"); void box.offsetWidth; box.classList.add("is-flash"); }
      if (!ok && box) { const r = document.createRange(); r.selectNodeContents(box); const s = getSelection(); if (s) { s.removeAllRanges(); s.addRange(r); } }
      toast(ok ? "Código embed copiado" : "Copie manualmente o código selecionado");
      clearTimeout(copyEmbed.t); copyEmbed.t = setTimeout(() => { btn.classList.remove("is-ok"); btn.textContent = "📋 Copiar Código Embed"; if (st) st.textContent = ""; }, 2400);
    }

    /* ---------- HUD comparativo (radar SVG) ---------- */
    let lastFocus = null;
    function radarSvg(items) {
      const cx = 240, cy = 190, R = 118, MIN = 0, n = AXES.length;
      const pt = (i, r) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      const rad = (s) => Math.max(0, Math.min(1, (s - MIN) / (100 - MIN))) * R;
      const ring = (p) => AXES.map((_, i) => pt(i, R * p).map((x) => x.toFixed(1)).join(",")).join(" ");
      const rings = [0.25, 0.5, 0.75, 1].map((p) => `<polygon points="${ring(p)}" class="owl-r-ring"/>`).join("");
      const spokes = AXES.map((_, i) => { const [x, y] = pt(i, R); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="owl-r-spoke"/>`; }).join("");
      const labels = AXES.map((a, i) => { const [x, y] = pt(i, R + 20); const anc = x < cx - 6 ? "end" : x > cx + 6 ? "start" : "middle"; return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anc}" class="owl-r-lbl">${esc(a.label)}</text>`; }).join("");
      const ticks = [0, 25, 50, 75, 100].map((s) => `<text x="${cx + 4}" y="${(cy - rad(s) - 2).toFixed(1)}" class="owl-r-tick">${s}</text>`).join("");
      const polys = items.map((it, k) => {
        const p = AXES.map((a, i) => pt(i, rad(scoreOf(it, a.key))).map((x) => x.toFixed(1)).join(",")).join(" ");
        const dots = AXES.map((a, i) => { const [x, y] = pt(i, rad(scoreOf(it, a.key))); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${CMP_COLORS[k]}" stroke="#07090e" stroke-width="1.5" tabindex="0" role="img" aria-label="${esc(it.name)} — ${esc(a.label)}: ${f1(scoreOf(it,a.key))}" data-point="${esc(it.name)} — ${esc(a.label)}: ${f1(scoreOf(it,a.key))}"><title>${esc(it.name)} — ${esc(a.label)}: ${f1(scoreOf(it, a.key))}</title></circle>`; }).join("");
        return `<g class="owl-r-series" style="animation-delay:${k * 120}ms"><polygon points="${p}" fill="${CMP_COLORS[k]}" fill-opacity=".16" stroke="${CMP_COLORS[k]}" stroke-width="2"/>${dots}</g>`;
      }).join("");
      const desc = items.map((it) => `${it.name}: ` + AXES.map((a) => `${a.label} ${f1(scoreOf(it, a.key))}`).join(", ")).join(". ");
      return `<svg viewBox="0 0 480 380" class="owl-radar" role="group" aria-label="Gráfico radar comparando ${esc(items.map((i) => i.name).join(", "))}"><desc>${esc(desc)}</desc>${rings}${spokes}${ticks}${polys}${labels}</svg>`;
    }
    function renderCompare() {
      const items = state.compare.map(comparedItem).filter(Boolean);
      const legend = items.map((it, i) => `<li style="--c:${CMP_COLORS[i]}"><i></i><span><strong>${esc(it.name)}${estimate(it)}</strong><small>${esc(it.provider)} • ${esc(TIERS[tierOf(it.freeTier)])}</small></span></li>`).join("");
      const rows = AXES.map((a) => {
        const best = Math.max(...items.map((it) => scoreOf(it, a.key)));
        return `<div class="owl-cmp-row"><div class="owl-cmp-k">${esc(a.label)} <span class="owl-winner">${esc(items.filter(it => scoreOf(it,a.key) === best).map(it => it.name + estimate(it)).join(" / "))} · ${f1(best)}</span></div><div class="owl-cmp-bars">${items.map((it, i) => { const s = scoreOf(it, a.key); return `<div class="owl-bar2${s === best ? " is-best" : ""}" style="--c:${CMP_COLORS[i]}"><i style="width:${clampScore(s)}%;animation-delay:${i * 90}ms"></i><b>${esc(it.name)}${estimate(it)} · ${f1(s)}${s === best ? " ★" : ""}</b></div>`; }).join("")}</div></div>`;
      }).join("");
      const facts = items.map((it, i) => `<div class="owl-fact" style="--c:${CMP_COLORS[i]}"><h4>${esc(it.name)}${estimate(it)}</h4><dl><dt>Cota grátis</dt><dd>${esc(it.freeQuota)}</dd><dt>Contexto</dt><dd>${esc(it.context)}</dd><dt>Planos / API</dt><dd>${esc(it.paidPlan)}</dd></dl></div>`).join("");
      els.modalCard.innerHTML = `<div class="owl-drawer-head"><h2 id="owl-cmp-title" class="owl-cmp-title">⚖ HUD Comparativo • ${items.length} modelos</h2><button type="button" class="owl-btn" data-act="cmp-close" id="owl-cmp-close">✕ Fechar (Esc)</button></div>
        <div class="owl-cmp-switch" role="group" aria-label="Visualização da comparação"><button type="button" class="owl-btn" data-act="cmp-mode" data-val="radar" aria-pressed="${state.compareMode === "radar"}">Radar</button><button type="button" class="owl-btn" data-act="cmp-mode" data-val="bars" aria-pressed="${state.compareMode === "bars"}">Barras</button><span class="owl-provider">Escala 0–100 · ★ líder por eixo (empates incluídos)</span></div>
        <div class="owl-cmp-body ${state.compareMode === "bars" ? "is-bars" : ""}"><div class="owl-cmp-left">${state.compareMode === "radar" ? radarSvg(items) + '<p class="owl-point-tip" role="status" aria-live="polite">Aponte ou foque um vértice para ver seu score.</p>' : ""}<ul class="owl-legend">${legend}</ul></div><div class="owl-cmp-right">${rows}</div></div><div class="owl-facts">${facts}</div>`;
    }
    function setModalBackground(blocked) {
      Array.from(container.children).forEach(el => { if (el !== els.modal && el !== els.toast) el.inert = blocked; });
    }
    function openCompare() {
      if (state.compare.length < 2) return;
      lastFocus = document.activeElement; state.detail = null; els.modal.classList.remove("is-detail"); renderCompare();
      els.modal.classList.remove("owl-hidden"); document.body.classList.add("owl-modal-open"); setModalBackground(true);
      const c = $("#owl-cmp-close"); if (c) c.focus();
    }
    function closeCompare() {
      if (els.modal.classList.contains("owl-hidden")) return false;
      els.modal.classList.add("owl-hidden"); els.modal.classList.remove("is-detail"); state.detail = null; document.body.classList.remove("owl-modal-open"); setModalBackground(false);
      if (lastFocus && lastFocus.isConnected) lastFocus.focus(); else els.search.focus();
      return true;
    }

    function openDetail(uid) {
      const it = getTop().items.find(i => i.uid === uid) || byUid.get(uid); if (!it) return;
      lastFocus = document.activeElement; state.detail = uid;
      els.modalCard.innerHTML = `<div class="owl-drawer-head"><h2 id="owl-cmp-title" class="owl-cmp-title">Ficha do modelo</h2><button type="button" class="owl-btn" data-act="cmp-close" id="owl-cmp-close">✕ Fechar</button></div><div class="owl-detail-id"><span class="owl-provider">${esc(it.provider)}</span><h3>${esc(it.name)}${estimate(it)}</h3><p>${esc(it.specialty)}</p></div>${it.est ? '<p class="owl-est-note">Registro estimado/sintético. Confirme na fonte oficial.</p>' : '<p class="owl-provider">Dados da base; não verificados em tempo real.</p>'}<div class="owl-detail-scores">${AXES.map(a=>`<div><span>${esc(a.label)}</span><b>${f1(scoreOf(it,a.key))}</b>${scoreBar(scoreOf(it,a.key))}</div>`).join("")}</div><dl class="owl-detail-facts"><dt>Gratuidade</dt><dd>${esc(TIERS[tierOf(it.freeTier)])} — ${esc(it.freeQuota)}</dd><dt>Contexto</dt><dd>${esc(it.context)}</dd><dt>Planos / API</dt><dd>${esc(it.paidPlan)}</dd><dt>Formatos / VRAM</dt><dd>${esc(it.metaCol1)}</dd><dt>Licença</dt><dd>${esc(it.licenseCol)}</dd></dl><div class="owl-act">${actHtml(it)}</div>`;
      els.modal.classList.remove("owl-hidden"); els.modal.classList.add("is-detail"); document.body.classList.add("owl-modal-open"); setModalBackground(true); $("#owl-cmp-close").focus();
    }
    /* ---------- exportação ---------- */
    function exportData(kind) {
      const v = view || computeView();
      if (!v.rows.length) { toast("Nada para exportar com os filtros atuais"); return; }
      const base = `owl-nexus-ai-${state.topId}-${state.tabId}`;
      if (kind === "json") {
        const payload = {
          exportedAt: new Date().toISOString(), dataVersion: data.version || null, top: state.topId, tab: state.tabId,
          filters: { query: state.query.trim(), free: state.free, provider: state.provider, ctx: state.ctx, favoritesOnly: state.favOnly, sort: state.sort },
          total: v.rows.length, results: v.rows.map((it) => Object.assign({ rank: v.rankMap.get(it.id), favorite: state.favs.has(it.uid) }, it))
        };
        download(base + ".json", "application/json", JSON.stringify(payload, null, 2));
      } else {
        const head = ["rank", "name", "provider", "specialty", "free_tier", "free_quota", "context", "context_k", "paid_plan", "price_in_per_1M", "price_out_per_1M", "price_unit", "monthly_usd", "score_selected", "general", "image", "video", "code", "popular", "extra", "license", "estimated", "favorite"];
        const lines = [head.join(",")].concat(v.rows.map((it) => [
          v.rankMap.get(it.id), it.name, it.provider, it.specialty, it.freeTier, it.freeQuota, it.context, it.ctxK, it.paidPlan,
          it.pricing.in, it.pricing.out, it.pricing.unit, it.pricing.monthly, scoreOf(it, v.tab.key), it.general, it.img, it.vid, it.code, it.pop,
          it.metaCol1 === "—" ? "" : it.metaCol1, it.licenseCol === "—" ? "" : it.licenseCol, it.est ? "yes" : "no", state.favs.has(it.uid) ? "yes" : "no"
        ].map(csvCell).join(",")));
        download(base + ".csv", "text/csv;charset=utf-8", "\uFEFF" + lines.join("\r\n"));
      }
      toast(`${kind.toUpperCase()} exportado (${v.rows.length} itens)`);
    }

    /* ---------- ações ---------- */
    function resetFilters() {
      onSearch.cancel();
      state.query = ""; state.free = "all"; state.provider = "all"; state.ctx = "all"; state.favOnly = false; state.limit = PAGE;
      els.search.value = ""; render();
    }
    function toggleSort(key) {
      if (key === "rank") state.sort = { key: null, dir: "desc" };
      else if (state.sort.key === key || (!state.sort.key && key === "score")) state.sort = { key, dir: (state.sort.key ? state.sort.dir : "desc") === "asc" ? "desc" : "asc" };
      else state.sort = { key, dir: DEFAULT_DIR[key] || "asc" };
      state.limit = PAGE; render();
    }
    function toggleCompare(uid, want) {
      const i = state.compare.indexOf(uid);
      if (want && i < 0) { if (state.compare.length >= MAX_CMP) { toast("Limite de 3 modelos na comparação"); return; } state.compare.push(uid); comparedEntries.set(uid, getTop().items.find(it => it.uid === uid) || byUid.get(uid)); }
      else if (!want && i >= 0) { state.compare.splice(i, 1); comparedEntries.delete(uid); }
      syncRowStates(); renderDock();
    }
    const actions = {
      top(b) { state.topId = b.dataset.val; state.provider = "all"; state.sort = { key: null, dir: "desc" }; state.limit = PAGE; populateProviders(); populateSort(); if (state.drawer) openDrawer(state.drawer, true); render(); },
      tab(b) { state.tabId = b.dataset.val; state.limit = PAGE; render(); },
      view(b) { state.view = b.dataset.val; render(); },
      drawer(b) { openDrawer(b.dataset.val); },
      "drawer-close"() { openDrawer(state.drawer); const b = container.querySelector("[data-act=drawer]"); if (b) b.focus(); },
      "export-json"() { exportData("json"); }, "export-csv"() { exportData("csv"); },
      reset: resetFilters,
      "fav-only"() { state.favOnly = !state.favOnly; state.limit = PAGE; render(); },
      "sort-dir"() { const k = state.sort.key || "score"; state.sort = { key: k, dir: (state.sort.key ? state.sort.dir : "desc") === "asc" ? "desc" : "asc" }; render(); },
      sort(b) { toggleSort(b.dataset.key); },
      more: appendMore,
      density() { state.density = state.density === "compact" ? "comfortable" : "compact"; try { localStorage.setItem(DENSITY_KEY,state.density); } catch (_) {} syncControls(); },
      "quick-free"(b) { state.free = state.free === b.dataset.val ? "all" : b.dataset.val; state.limit = PAGE; render(); },
      "quick-ctx"() { state.ctx = state.ctx === "1m" ? "all" : "1m"; state.limit = PAGE; render(); },
      details(b) { openDetail(b.dataset.uid); },
      "cmp-mode"(b) { if (["radar","bars"].includes(b.dataset.val)) { state.compareMode=b.dataset.val; renderCompare(); els.modalCard.querySelector('[data-act="cmp-mode"][data-val="'+state.compareMode+'"]').focus(); } },
      chip(b) { const k = b.dataset.val; if (k === "q") { onSearch.cancel(); state.query = ""; els.search.value = ""; } else if (k === "free") state.free = "all"; else if (k === "provider") state.provider = "all"; else if (k === "ctx") state.ctx = "all"; else if (k === "fav") state.favOnly = false; state.limit = PAGE; render(); },
      star(b) {
        const uid = b.dataset.uid;
        if (state.favs.has(uid)) state.favs.delete(uid); else state.favs.add(uid);
        saveFavs(state.favs);
        if (state.favOnly) render(); else { syncRowStates(); renderHud(view); syncControls(); }
        const it = byUid.get(uid); toast(state.favs.has(uid) ? `★ ${it ? it.name : "Modelo"} salvo nos favoritos` : "Removido dos favoritos");
      },
      "cmp-remove"(b) { toggleCompare(b.dataset.uid, false); if (!els.modal.classList.contains("owl-hidden")) { if (state.compare.length < 2) closeCompare(); else renderCompare(); } },
      "cmp-clear"() { state.compare = []; comparedEntries.clear(); syncRowStates(); renderDock(); },
      "cmp-open": openCompare, "cmp-close": closeCompare,
      "copy-embed": copyEmbed
    };

    const listeners = new AbortController();
    const listen = (target, type, handler) => target.addEventListener(type, handler, {signal: listeners.signal});
    listen(container, "click", (e) => {
      const b = e.target.closest("[data-act]");
      if (b && b.dataset.act !== "cmp" && Object.prototype.hasOwnProperty.call(actions,b.dataset.act) && container.contains(b)) actions[b.dataset.act](b);
      else if (e.target === els.modal) closeCompare();
    });
    const pointTip = e => { const point = e.target.closest("[data-point]"); if (point) { const tip = els.modalCard.querySelector(".owl-point-tip"); if (tip) tip.textContent = point.dataset.point; } };
    listen(container, "pointerover", pointTip);
    listen(container, "focusin", pointTip);
    listen(container, "change", (e) => {
      const t = e.target;
      if (t.dataset.act === "cmp") { toggleCompare(t.dataset.uid, t.checked); return; }
      if (t === els.free) { state.free = t.value; state.limit = PAGE; render(); }
      else if (t === els.prov) { state.provider = t.value; state.limit = PAGE; render(); }
      else if (t === els.ctx) { state.ctx = t.value; state.limit = PAGE; render(); }
      else if (t === els.sort) { const k = t.value; if (k === "rank") state.sort = { key: null, dir: "desc" }; else state.sort = { key: k, dir: DEFAULT_DIR[k] || "asc" }; render(); }
      else if (t.dataset.f === "calcA" || t.dataset.f === "calcB") { state[t.dataset.f] = t.value; updateCalc(); }
    });
    const onSearch = debounce((val) => { state.query = val.slice(0, 120); state.limit = PAGE; schedule(); }, 180);
    listen(container, "input", (e) => {
      const t = e.target;
      if (t === els.search) onSearch(t.value);
      else if (t.dataset.f === "inM" || t.dataset.f === "outM") { const n = Number(t.value); state[t.dataset.f] = Number.isFinite(n) ? Math.max(0, Math.min(1e6, n)) : 0; updateCalc(); }
      else if (t.dataset.f === "embedBase" || t.dataset.f === "embedH") { state[t.dataset.f] = t.value; updateEmbedCode(); }
    });
    listen(els.tabs, "keydown", (e) => {
      const keys = { ArrowRight: 1, ArrowLeft: -1, Home: "first", End: "last" };
      if (!(e.key in keys)) return;
      e.preventDefault();
      let i = TABS.findIndex((t) => t.id === state.tabId);
      i = keys[e.key] === "first" ? 0 : keys[e.key] === "last" ? TABS.length - 1 : (i + keys[e.key] + TABS.length) % TABS.length;
      state.tabId = TABS[i].id; state.limit = PAGE; render();
      const btn = $("#owl-tab-" + TABS[i].id); if (btn) btn.focus();
    });
    function onKey(e) {
      if (!container.isConnected) return;
      const tag = (e.target.tagName || "").toLowerCase(), typing = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
      if (e.key === "/" && els.modal.classList.contains("owl-hidden") && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); els.search.focus(); els.search.select(); return; }
      if (e.key === "Escape") {
        if (closeCompare()) { e.preventDefault(); return; }
        if (state.drawer) { e.preventDefault(); openDrawer(state.drawer); return; }
        if (e.target === els.search && (els.search.value || state.query)) { e.preventDefault(); onSearch.cancel(); els.search.value = ""; state.query = ""; schedule(); }
        else if (e.target === els.search) els.search.blur();
        return;
      }
      if (e.key === "Tab" && !els.modal.classList.contains("owl-hidden")) {
        const f = [...els.modal.querySelectorAll("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex='-1'])")];
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    listen(document, "keydown", onKey);

    buildStatic();
    render();
    return { state, render, destroy() { closeCompare(); listeners.abort(); onSearch.cancel(); if (raf) cancelAnimationFrame(raf); clearTimeout(toast.t); clearTimeout(copyEmbed.t); } };
  }

  window.OwlNexusAI = { mount, parseParams, version: "3.0" };
})();
