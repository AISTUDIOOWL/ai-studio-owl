import "./style.css";
import "./neon-theme.css";
import "./aux-pages.css";
import "./crypto-page.css";
import { tokenSection } from "./tokenomics";
import { initWallet } from "./wallet";
import { initLanguageSwitcher } from "./i18n";
import { initThemeToggle } from "./theme";

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<div class="owl-aux-shell owl-crypto-shell">
<header class="owl-aux-header"><a class="owl-aux-brand" href="/"><img src="/images/logo-badge.webp" alt="" width="42" height="42"><strong>AI STUDIO OWL</strong></a><nav aria-label="Navigation"><a href="/">Back to main site</a><a href="/games/">GAMES</a><a href="/tools/">TOOLS</a></nav><div class="owl-aux-lang" role="group" aria-label="Select language"><button data-language="en" type="button">EN</button><button data-language="pt-BR" type="button">BR</button><button data-language="es" type="button">ES</button><button id="themeToggle" type="button" aria-label="Switch theme" title="Switch theme" aria-pressed="false">◐</button></div><button class="wallet-btn" id="walletBtn" type="button"><span class="wallet-dot"></span><span id="walletLabel">CONNECT WALLET</span></button></header>
<main class="owl-crypto-main"><section class="owl-crypto-intro"><div class="owl-aux-kicker">AI STUDIO OWL / DIGITAL ECOSYSTEM</div><h1>BLOCKCHAIN &amp; CRYPTO</h1><p>Explore our blockchain initiatives and community token project.</p></section>${tokenSection}</main>
<footer class="owl-aux-footer">AI STUDIO OWL · BLOCKCHAIN &amp; CRYPTO</footer><div class="toast" id="toast" role="status" aria-live="polite"></div>
</div>`;
initLanguageSwitcher();
initThemeToggle();
const toast = document.querySelector<HTMLDivElement>("#toast")!;
let timer: number | undefined;
initWallet(message => { toast.textContent = message; toast.classList.add("show"); window.clearTimeout(timer); timer = window.setTimeout(() => toast.classList.remove("show"), 3200); });
if (location.hash === "#token") document.getElementById("token")?.scrollIntoView();
