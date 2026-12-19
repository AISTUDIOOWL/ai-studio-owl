import "./style.css";
import "./neon-theme.css";
import "./aux-pages.css";
import "./crypto-page.css";
import { NFT_COLLECTIONS } from "./nfts";
import { initNftCards } from "./nftFx";
const img = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;
const esc = (v: string) => v.replace(/[&<>"\x27]/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","\x27":"&#39;"}[ch]!));
import { TOKEN_CA } from "./config";
import { tokenSection } from "./tokenomics";
import { initWallet } from "./wallet";
import { initLanguageSwitcher } from "./i18n";
import { initThemeToggle } from "./theme";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<div class="owl-aux-shell owl-crypto-shell">
<header class="owl-aux-header"><a class="owl-aux-brand" href="/"><img src="/images/logo-badge.webp" alt="" width="42" height="42"><strong>AI STUDIO OWL</strong></a><nav aria-label="Navigation"><a href="/">Back to main site</a><a href="/games/">GAMES</a><a href="/tools/">TOOLS</a></nav><div class="owl-aux-lang" role="group" aria-label="Select language"><button data-language="en" type="button">EN</button><button data-language="pt-BR" type="button">BR</button><button data-language="es" type="button">ES</button><button id="themeToggle" type="button" aria-label="Switch theme" title="Switch theme" aria-pressed="false">◐</button></div><button class="wallet-btn" id="walletBtn" type="button"><span class="wallet-dot"></span><span id="walletLabel">CONNECT WALLET</span></button></header>
<main class="owl-crypto-main"><section class="owl-crypto-intro"><div class="owl-aux-kicker">AI STUDIO OWL / DIGITAL ECOSYSTEM</div><h1>BLOCKCHAIN &amp; CRYPTO</h1><p>Explore our blockchain initiatives and community token project.</p></section>${tokenSection}<section class="owl-market"><div class="owl-market-head"><div><div class="owl-aux-kicker">MARKET TERMINAL / SOLANA</div><h2>$OWL / SOL</h2><p>Live market data · DEX Screener</p></div><a class="owl-market-link" href="https://pump.fun/coin/${TOKEN_CA}" target="_blank" rel="noopener noreferrer">PUMP.FUN ↗</a></div><div class="owl-market-stats">${["Price (USD)","Market cap","24h volume","Liquidity"].map((label,i)=>`<div><small>${label}</small><strong id="owlStat${i}">—</strong></div>`).join("")}</div><div id="owlMarketChart" style="width:100%;min-height:120px" role="region" aria-label="OWL market chart"><p id="owlChartStatus" role="status">Loading market data…</p></div></section><section class="nft-section" id="divine-collection">
        <div class="nft-bg" style="background-image:url(${img("banner-glow.webp")})"></div>
        <div class="section-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span> THE VAULT</div><h2>THE DIVINE COLLECTION</h2></div><div class="section-note">GENESIS / NFT PREVIEW</div></div>
        ${NFT_COLLECTIONS.filter(collection => collection.id === "divine").map(({ id, label, cards }) => `<section class="nft-collection nft-collection--${id}" aria-labelledby="nft-collection-${id}">
          <h3 id="nft-collection-${id}">${esc(label)}</h3>
          <div class="nft-grid">
          ${cards.map((n) => {
            const [width, height] = n.imageSize ?? [1084, 1451];
            return `<article class="nft-card${n.accent ? " nft-" + n.accent : ""}" id="nft-${esc(n.id)}">
            <div class="nft-frame" data-tilt><img src="${img(n.image)}" alt="${esc(n.alt)}" loading="lazy" decoding="async" width="${width}" height="${height}" /><span class="nft-glare" aria-hidden="true"></span></div>
            <div class="nft-info"><div><div class="game-kicker">${esc(n.kicker)}</div><h4>${esc(n.name)}</h4><small>${esc(n.role)}</small></div>${n.price ? `<span class="nft-price">${esc(n.price)}</span>` : ""}</div>
            <div class="nft-actions"><button class="button button-primary nft-3d" type="button" data-3d="${esc(n.id)}">VIEW IN 3D <span>◆</span></button><a class="button button-ghost nft-bio" href="/#lore">READ BIO <span>→</span></a></div>
          </article>`; }).join("")}
          </div>
        </section>`).join("")}
        <p class="nft-note">CONCEPT ART // PREVIEW ONLY // MINTING IS NOT LIVE</p>
      </section></main>
<footer class="owl-aux-footer">AI STUDIO OWL · BLOCKCHAIN &amp; CRYPTO</footer><div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>`;
initLanguageSwitcher();
initThemeToggle();
initNftCards();
const toast = document.querySelector<HTMLDivElement>("#toast")!;
let timer: number | undefined;
initWallet(message => { toast.textContent = message; toast.classList.add("show"); window.clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove("show"), 3200); });
if (location.hash === "#token") document.getElementById("token")?.scrollIntoView();

async function loadOwlChart() {
 const status = document.getElementById("owlChartStatus")!;
 try {
  const response = await fetch("https://api.dexscreener.com/token-pairs/v1/solana/" + encodeURIComponent(TOKEN_CA), {signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("Market data unavailable");
  const pairs = await response.json() as Array<{chainId:string;dexId:string;pairAddress:string;baseToken:{address:string};liquidity?:{usd?:number};priceUsd?:string;marketCap?:number;volume?:{h24?:number}}>;
  const pair = pairs.filter(p => p.chainId === "solana" && p.baseToken?.address === TOKEN_CA && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(p.pairAddress)).sort((a,b) => (b.liquidity?.usd ?? 0)-(a.liquidity?.usd ?? 0))[0];
  if (!pair) throw new Error("Pair not indexed");
  const values = [pair.priceUsd ? Number(pair.priceUsd) : undefined, pair.marketCap, pair.volume?.h24, pair.liquidity?.usd];
  values.forEach((v,i) => { const el = document.getElementById("owlStat"+i); if(el && v !== undefined && Number.isFinite(v)) el.textContent = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:i===0?10:2}).format(v); });
  const frame = document.createElement("iframe");
  frame.title = "OWL market chart — DEX Screener";
  frame.src = "https://dexscreener.com/solana/" + pair.pairAddress + "?embed=1&theme=dark&trades=0&info=0";
  frame.style.cssText = "width:100%;height:clamp(440px,70vh,760px);border:0;display:block";
  frame.referrerPolicy = "no-referrer";
  status.replaceWith(frame);
 } catch { status.textContent = "Chart temporarily unavailable or token not indexed yet. Use the original Pump.fun chart above."; }
}
void loadOwlChart();

const copy = document.getElementById("owlCopyCA");
copy?.addEventListener("click", async () => { try { await navigator.clipboard.writeText(TOKEN_CA); copy.textContent = "COPIED"; } catch { copy.textContent = "SELECT ADDRESS TO COPY"; } });
