import "./style.css";
import "./neon-theme.css";
import "./aux-pages.css";
import "./crypto-page.css";
import { TOKEN_CA } from "./config";
import { tokenSection } from "./tokenomics";
import { initWallet } from "./wallet";
import { initLanguageSwitcher } from "./i18n";
import { initThemeToggle } from "./theme";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<div class="owl-aux-shell owl-crypto-shell">
<header class="owl-aux-header"><a class="owl-aux-brand" href="/"><img src="/images/logo-badge.webp" alt="" width="42" height="42"><strong>AI STUDIO OWL</strong></a><nav aria-label="Navigation"><a href="/">Back to main site</a><a href="/games/">GAMES</a><a href="/tools/">TOOLS</a></nav><div class="owl-aux-lang" role="group" aria-label="Select language"><button data-language="en" type="button">EN</button><button data-language="pt-BR" type="button">BR</button><button data-language="es" type="button">ES</button><button id="themeToggle" type="button" aria-label="Switch theme" title="Switch theme" aria-pressed="false">◐</button></div><button class="wallet-btn" id="walletBtn" type="button"><span class="wallet-dot"></span><span id="walletLabel">CONNECT WALLET</span></button></header>
<main class="owl-crypto-main"><section class="owl-crypto-intro"><div class="owl-aux-kicker">AI STUDIO OWL / DIGITAL ECOSYSTEM</div><h1>BLOCKCHAIN &amp; CRYPTO</h1><p>Explore our blockchain initiatives and community token project.</p></section>${tokenSection}<section class="aso-card" style="margin:24px 0;min-width:0"><h2>$OWL / SOL — MARKET CHART</h2><p>Market data by DEX Screener. <a href="https://pump.fun/coin/${TOKEN_CA}" target="_blank" rel="noopener noreferrer">Original Pump.fun chart ↗</a></p><div id="owlMarketChart" style="width:100%;min-height:120px" role="region" aria-label="OWL market chart"><p id="owlChartStatus" role="status">Loading market data…</p></div></section></main>
<footer class="owl-aux-footer">AI STUDIO OWL · BLOCKCHAIN &amp; CRYPTO</footer><div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>`;
initLanguageSwitcher();
initThemeToggle();
const toast = document.querySelector<HTMLDivElement>("#toast")!;
let timer: number | undefined;
initWallet(message => { toast.textContent = message; toast.classList.add("show"); window.clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove("show"), 3200); });
if (location.hash === "#token") document.getElementById("token")?.scrollIntoView();

async function loadOwlChart() {
 const status = document.getElementById("owlChartStatus")!;
 try {
  const response = await fetch("https://api.dexscreener.com/token-pairs/v1/solana/" + encodeURIComponent(TOKEN_CA), {signal: AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("Market data unavailable");
  const pairs = await response.json() as Array<{chainId:string;dexId:string;pairAddress:string;baseToken:{address:string};liquidity?:{usd?:number}}>;
  const pair = pairs.filter(p => p.chainId === "solana" && p.baseToken?.address === TOKEN_CA && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(p.pairAddress)).sort((a,b) => (b.liquidity?.usd ?? 0)-(a.liquidity?.usd ?? 0))[0];
  if (!pair) throw new Error("Pair not indexed");
  const frame = document.createElement("iframe");
  frame.title = "OWL market chart — DEX Screener";
  frame.src = "https://dexscreener.com/solana/" + pair.pairAddress + "?embed=1&theme=dark&trades=0&info=0";
  frame.style.cssText = "width:100%;height:clamp(420px,65vh,720px);border:0;display:block";
  frame.referrerPolicy = "no-referrer";
  status.replaceWith(frame);
 } catch { status.textContent = "Chart temporarily unavailable or token not indexed yet. Use the original Pump.fun chart above."; }
}
void loadOwlChart();
