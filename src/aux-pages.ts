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
  <main>${aiPage ? `<section class="owl-workspace" aria-label="OWL_AI">
 <aside class="owl-workspace-intro">
  <img src="/images/owl-ai-logo.webp" alt="" width="200" height="200">
  <div class="owl-aux-kicker">AI STUDIO OWL</div>
  <h1>OWL_AI</h1>
  <p data-owl-copy="intro">Your assistant for games, creative tools and the OWL universe.</p>
  <div class="owl-workspace-links">
   <a href="#roadmap" data-owl-copy="roadmap">Development roadmap</a>
   <a href="/downloads.html">WORLD OWL SURVIVAL</a>
   <a href="/tools/owl-image-analysis/">OWL Image Analysis</a>
   <a href="/tools/character-studio/">OWL Character Studio</a>
  </div>
  <p class="owl-aux-note" data-owl-copy="quota">Free cloud access depends on daily quota and service availability. The offline guide is always available.</p>
 </aside>
 <div id="owl-chat-mount"></div>
</section><section class="owl-aux-roadmap" id="roadmap" aria-label="OWL_AI evolution roadmap"><div id="owl-ai-roadmap"></div></section>` : owlTwinsMarkup().replace('href="#join"', 'href="/#join"')}</main>
  <footer class="owl-aux-footer">AI STUDIO OWL · ${aiPage ? "TOOLS" : "CREATORS"}</footer>
</div>`;
initLanguageSwitcher();
if (aiPage) {
  initOwlAi(document.getElementById("owl-chat-mount")!);
  initOwlAiRoadmap("#owl-ai-roadmap", "/data/owl-ai-roadmap.json");
  const copy = {
    en: {intro:"Your assistant for games, creative tools and the OWL universe.",roadmap:"Development roadmap",quota:"Free cloud access depends on daily quota and service availability. The offline guide is always available."},
    "pt-BR": {intro:"Seu assistente para jogos, ferramentas criativas e o universo OWL.",roadmap:"Roadmap de desenvolvimento",quota:"O acesso gratuito à nuvem depende das cotas diárias e da disponibilidade do serviço. O guia offline está sempre disponível."},
    es: {intro:"Tu asistente para juegos, herramientas creativas y el universo OWL.",roadmap:"Hoja de ruta",quota:"El acceso gratuito a la nube depende de la cuota diaria y del servicio. La guía offline siempre está disponible."}
  };
  const updateCopy=()=>{
    const lang=document.documentElement.lang.toLowerCase();
    const dict=copy[lang.startsWith("pt")?"pt-BR":lang.startsWith("es")?"es":"en"];
    document.querySelectorAll<HTMLElement>("[data-owl-copy]").forEach(node=>{
      const key=node.dataset.owlCopy as keyof typeof dict;
      if(dict[key]&&node.textContent!==dict[key])node.textContent=dict[key];
    });
  };
  updateCopy();
  new MutationObserver(updateCopy).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
}
