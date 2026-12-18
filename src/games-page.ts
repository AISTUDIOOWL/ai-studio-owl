import "./style.css";
import "./neon-theme.css";
import "./aux-pages.css";
import "./games-page.css";
import { GAMES, STATUS_LABEL, safeUrl, type Game } from "./games";
import { SITE_URL } from "./config";
import { initLanguageSwitcher } from "./i18n";
import { initAnalytics, track } from "./analytics";
import { initThemeToggle } from "./theme";

const img = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;
function artFor(game: Game): string {
  if (game.cover) {
    return `
  <div class="game-art game-cover">
    <img src="${img(game.cover)}" alt="" loading="lazy" decoding="async"${game.coverPos ? ` style="object-position:${esc(game.coverPos)}"` : ""} />
    ${game.status === "alpha" ? "" : `<div class="game-art-tag">${esc(STATUS_LABEL[game.status])}</div>`}
  </div>`;
  }
  return `<div class="game-art game-cover"><span class="game-art-tag">${esc(STATUS_LABEL[game.status])}</span></div>`;
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}


function actionFor(game: Game): string {
  const href = safeUrl(game.url);
  if (!href) {
    return `<span class="button button-ghost launch-btn is-disabled" role="link" aria-disabled="true">COMING SOON</span>`;
  }
  return `<a class="button button-primary launch-btn" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-play="${esc(game.id)}">${game.status === "alpha" ? "PLAY ALPHA" : `PLAY ${esc(game.title)}`} <span aria-hidden="true">↗</span></a>`;
}

// Set each public HTTPS release URL and SHA-256 together before building.
// The browser game stays independent of the Survival installers.
function survivalDownloads(): string {
  const platforms = [
    ["Android", "apk", import.meta.env.VITE_OWL_APK_URL, import.meta.env.VITE_OWL_APK_SHA256],
    ["Windows", "exe", import.meta.env.VITE_OWL_EXE_URL, import.meta.env.VITE_OWL_EXE_SHA256],
  ] as const;
  const items = platforms.map(([platform, ext, raw, digest]) => {
    const label = esc(platform + " · " + ext.toUpperCase());
    const pending = `<span class="button button-ghost is-disabled" aria-disabled="true">${label} · Coming soon</span>`;
    if (!raw || !/^[0-9a-f]{64}$/i.test(digest || "")) return pending;
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || url.username || url.password ||
          !url.pathname.toLowerCase().endsWith("." + ext)) return pending;
      return `<div style="min-width:0;flex:1 1 190px">
        <a class="button button-ghost" href="${esc(url.href)}" download rel="noopener noreferrer" aria-label="Download World Owl Survival for ${label}">↓ ${label}</a>
        <details style="margin-top:6px;font-size:12px;overflow-wrap:anywhere"><summary>SHA-256</summary><code>${esc(digest)}</code></details>
      </div>`;
    } catch {
      return pending;
    }
  });
  return `<section aria-label="World Owl Survival downloads" style="margin-top:18px">
    <div class="game-kicker">WORLD OWL SURVIVAL · DOWNLOADS</div>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px">${items.join("")}</div>
  </section>`;
}

function gameCard(game: Game): string {
  return `
    <article class="game-card" id="game-${esc(game.id)}">
      ${artFor(game)}
      <div class="game-info">
        <div class="game-info-top">
          <div><div class="game-kicker">${esc(game.kicker)}</div><h3>${esc(game.title)}</h3></div>
          <span class="status-pill is-${game.status}"><i></i> ${STATUS_LABEL[game.status]}</span>
        </div>
        <p>${esc(game.summary)}</p>
        <div class="game-meta">${game.meta.map((m) => `<span>${esc(m)}</span>`).join("")}</div>
        <div class="game-actions">${actionFor(game)}<button class="button button-ghost share-btn" type="button" data-share="${esc(game.id)}">SHARE <span>↗</span></button></div>
        ${game.id === "ai-world-owl" ? survivalDownloads() : ""}
      </div>
    </article>`;
}


async function shareGame(id: string): Promise<void> {
  const game = GAMES.find((g) => g.id === id);
  if (!game) return;
  const url = `${SITE_URL.replace(/\/$/, "")}/games/#game-${id}`;
  const text = `${game.title} — discover it on AI STUDIO OWL`;
  track("Share", { game: id });
  if (navigator.share) {
    try { await navigator.share({ title: game.title, text, url }); return; }
    catch (err) { if ((err as DOMException).name === "AbortError") return; }
  }
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank", "noopener,noreferrer");
}


const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
<div class="owl-aux-shell owl-games-shell">
  <header class="owl-aux-header">
    <a class="owl-aux-brand" href="/"><img src="/images/logo-badge.webp" alt="" width="42" height="42"><strong>AI STUDIO OWL</strong></a>
    <nav aria-label="Navigation"><a href="/">Back to main site</a><a href="/tools/">TOOLS</a><a href="/influencers/">CREATORS</a></nav>
    <div class="owl-aux-lang" role="group" aria-label="Select language"><button data-language="en" type="button">EN</button><button data-language="pt-BR" type="button">BR</button><button data-language="es" type="button">ES</button><button id="themeToggle" type="button" aria-label="Switch theme" title="Switch theme" aria-pressed="false">◐</button></div>
  </header>
  <main id="games" class="owl-games-main">
    <section class="owl-games-intro"><div class="owl-aux-kicker">AI STUDIO OWL / GAME STUDIO</div><h1>GAMES</h1><p>Explore our game catalogue, from playable alpha builds to upcoming releases.</p></section>
    <section class="games-list" aria-label="Game catalogue">${GAMES.map(gameCard).join("")}</section>
  </main>
  <footer class="owl-aux-footer">AI STUDIO OWL · GAMES</footer>
</div>`;
initLanguageSwitcher();
initThemeToggle();
initAnalytics();
app.addEventListener("click", e => {
  const target = e.target as HTMLElement;
  const play = target.closest<HTMLElement>("[data-play]");
  if (play?.dataset.play) track("Play Click", { game: play.dataset.play });
  const share = target.closest<HTMLElement>("[data-share]");
  if (share?.dataset.share) void shareGame(share.dataset.share);
});
if (location.hash.startsWith("#game-")) document.getElementById(location.hash.slice(1))?.scrollIntoView();
