/** Official $OWL token information. */
import { TOKEN_SYMBOL, TOKEN_NAME, TOKEN_CA } from "./config";

const esc = (v: string): string =>
  v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

export const tokenSection = `
  <section class="token-section aso-section" id="token">
    <div class="section-heading">
      <div><div class="eyebrow"><span class="eyebrow-line"></span> THE COMMUNITY TOKEN</div><h2>AI STUDIO OWL <span>${esc(TOKEN_SYMBOL)}</span></h2></div>
      <div class="section-note">PUMP.FUN LAUNCH<br/>LIVE ON SOLANA</div>
    </div>
    <div class="aso-card">
      <div class="aso-card-head"><img class="aso-coin" src="${import.meta.env.BASE_URL}images/coin-owl.webp" alt="AI STUDIO OWL bronze coin with the mechanical owl emblem" width="96" height="96" loading="lazy" decoding="async" /><div><small>${esc(TOKEN_NAME).toUpperCase()} TOKEN</small><h3>${esc(TOKEN_SYMBOL)}</h3></div><span class="aso-status">LIVE ON SOLANA</span></div>
      <p>The community token for the AI STUDIO OWL ecosystem, launched on Solana via Pump.fun.</p>
      <div class="aso-facts">
        <div><small>TICKER</small><b>${esc(TOKEN_SYMBOL)}</b></div>
        <div><small>LAUNCH PLATFORM</small><b>pump.fun</b></div>
        <div><small>LAUNCH STATUS</small><b>LIVE ON SOLANA</b></div>
      </div>
      <div class="aso-ca"><small>CONTRACT ADDRESS (CA)</small><code style="overflow-wrap:anywhere">CA: ${esc(TOKEN_CA)}</code><div class="owl-token-actions"><button type="button" id="owlCopyCA">COPY ADDRESS</button><a href="https://pump.fun/coin/${esc(TOKEN_CA)}" target="_blank" rel="noopener noreferrer">VIEW ON PUMP.FUN ↗</a><a href="https://solscan.io/token/${esc(TOKEN_CA)}" target="_blank" rel="noopener noreferrer">SOLSCAN ↗</a></div></div>
      <p class="aso-disclaimer">Crypto assets are volatile and may lose all value. No returns or in-game utility are guaranteed. Verify the token address before trading.</p>
    </div>
  </section>`;
