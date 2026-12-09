import "./style.css";
import "./neon-theme.css";
import "./owl-ai.css";
import "./aux-pages.css";
import { initLanguageSwitcher } from "./i18n";
import { initOwlAi } from "./owl-ai";
import { initOwlAiRoadmap } from "./owl-ai-roadmap";
import { owlTwinsMarkup } from "./owl-twins";

const aiPage = document.body.dataset.owlPage === "owl-ai";
const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
<div class="owl-aux-shell">
  <header class="owl-aux-header">
    <a class="owl-aux-brand" href="/"><img src="/images/logo-badge.webp" alt="" width="42" height="42"><strong>AI STUDIO OWL</strong></a>
    <nav aria-label="Navigation"><a href="/">Back to main site</a><a href="/tools/">Back to Tools</a></nav>
    <div class="owl-aux-lang" role="group" aria-label="Select language"><button data-language="en" type="button">EN</button><button data-language="pt-BR" type="button">BR</button><button data-language="es" type="button">ES</button></div>
  </header>
  <main>${aiPage ? `<section class="owl-aux-hero"><img src="/images/owl-ai-logo.webp" alt="OWL_AI" width="120" height="120"><div><div class="owl-aux-kicker">AI STUDIO OWL / R&amp;D</div><h1>OWL_AI</h1><h2>AI assistant</h2><p>Explore the assistant, its development roadmap and release history.</p><button type="button" id="auxOpenChat" class="owl-aux-action">Open OWL_AI chat</button><p class="owl-aux-note">AI responses depend on service availability.</p></div></section><section class="owl-aux-roadmap" id="roadmap" aria-label="OWL_AI evolution roadmap"><div id="owl-ai-roadmap"></div></section>` : owlTwinsMarkup().replace('href="#join"', 'href="/#join"')}</main>
  <footer class="owl-aux-footer">AI STUDIO OWL · ${aiPage ? "TOOLS" : "CREATORS"}</footer>
</div>`;
initLanguageSwitcher();
if (aiPage) {
  initOwlAi();
  initOwlAiRoadmap("#owl-ai-roadmap", "/data/owl-ai-roadmap.json");
  document.getElementById("auxOpenChat")?.addEventListener("click", () => {
    const fab = document.querySelector<HTMLButtonElement>("#owlAiRoot .owl-ai-fab");
    if (fab?.getAttribute("aria-expanded") !== "true") fab?.click();
  });
}
