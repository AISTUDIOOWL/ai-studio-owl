/** OWL_AI chat widget. Talks to /api/owl-ai (streamed SSE) and follows the site language (EN / PT-BR / ES). */
import { coreConfigured, requestCore, validBetaKey } from "./owl-core-client";

type Lang = "en" | "pt-BR" | "es";

const ENDPOINT: string = import.meta.env?.VITE_OWL_AI_ENDPOINT ?? "/api/owl-ai";
const MAX_INPUT = 800;
const MAX_HISTORY = 8;

interface Strings {
  title: string; sub: string; open: string; close: string; placeholder: string; send: string; hello: string;
  thinking: string; offline: string; busy: string; rate: string; error: string; note: string; chips: string[];
}

const T: Record<Lang, Strings> = {
  en: {
    title: "OWL_AI", sub: "AI STUDIO OWL assistant", open: "Open OWL_AI chat", close: "Close chat", placeholder: "Ask OWL_AI…", send: "Send",
    hello: "Systems online. I'm OWL_AI, your guide to the AI STUDIO OWL universe. What are you curious about?",
    thinking: "Scanning the grid…", offline: "OWL_AI is offline right now. Please try again later.", busy: "I'm helping other explorers. Try again in a moment.",
    rate: "You're sending messages too fast. Please wait a minute.", error: "Signal lost. Please try again.",
    note: "EXPERIMENTAL BUILD · AI can be wrong. Not financial advice. Never share your seed phrase.",
    chips: ["What is AI STUDIO OWL?", "Which games can I play?", "How do I stay safe with wallets?"],
  },
  "pt-BR": {
    title: "OWL_AI", sub: "Assistente do AI STUDIO OWL", open: "Abrir chat da OWL_AI", close: "Fechar chat", placeholder: "Pergunte à OWL_AI…", send: "Enviar",
    hello: "Sistemas online. Sou a OWL_AI, sua guia pelo universo do AI STUDIO OWL. O que você quer saber?",
    thinking: "Escaneando a grade…", offline: "A OWL_AI está offline agora. Tente novamente mais tarde.", busy: "Estou ajudando outros exploradores. Tente de novo em instantes.",
    rate: "Você está enviando mensagens rápido demais. Aguarde um minuto.", error: "Sinal perdido. Tente novamente.",
    note: "VERSÃO EXPERIMENTAL · A IA pode errar. Não é conselho financeiro. Nunca compartilhe sua frase-semente.",
    chips: ["O que é o AI STUDIO OWL?", "Quais jogos posso jogar?", "Como me proteger com carteiras?"],
  },
  es: {
    title: "OWL_AI", sub: "Asistente de AI STUDIO OWL", open: "Abrir chat de OWL_AI", close: "Cerrar chat", placeholder: "Pregunta a OWL_AI…", send: "Enviar",
    hello: "Sistemas en línea. Soy OWL_AI, tu guía por el universo de AI STUDIO OWL. ¿Qué quieres saber?",
    thinking: "Escaneando la red…", offline: "OWL_AI está fuera de línea ahora. Inténtalo más tarde.", busy: "Estoy ayudando a otros exploradores. Inténtalo en un momento.",
    rate: "Estás enviando mensajes muy rápido. Espera un minuto.", error: "Señal perdida. Inténtalo de nuevo.",
    note: "VERSIÓN EXPERIMENTAL · La IA puede equivocarse. No es consejo financiero. Nunca compartas tu frase semilla.",
    chips: ["¿Qué es AI STUDIO OWL?", "¿Qué juegos puedo jugar?", "¿Cómo me protejo con billeteras?"],
  },
};

function currentLang(): Lang {
  const l = (document.documentElement.lang || "en").toLowerCase();
  if (l.startsWith("pt")) return "pt-BR";
  if (l.startsWith("es")) return "es";
  return "en";
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function initOwlAi(): void {
  if (document.getElementById("owlAiRoot")) return;

  const root = el("div", "owl-ai");
  root.id = "owlAiRoot";
  root.setAttribute("translate", "no");

  const fab = el("button", "owl-ai-fab");
  fab.type = "button";
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", "owlAiPanel");
  const emblem = (cls: string): HTMLImageElement => {
    const img = el("img", cls);
    img.addEventListener("error", () => { img.src = `${import.meta.env.BASE_URL}images/logo-badge.webp`; }, { once: true });
    img.src = `${import.meta.env.BASE_URL}images/owl-ai-logo.webp`; // dedicated OWL_AI identity
    img.alt = "";
    img.decoding = "async";
    img.width = 256; img.height = 256;
    return img;
  };
  const fabVisual = el("span", "owl-ai-fab-visual");
  fabVisual.setAttribute("aria-hidden", "true");
  fabVisual.append(emblem("owl-ai-fab-image"));
  fab.append(fabVisual, el("span", "owl-ai-fab-ring"));

  const panel = el("section", "owl-ai-panel");
  panel.id = "owlAiPanel";
  panel.setAttribute("role", "dialog");
  panel.hidden = true;

  const head = el("header", "owl-ai-head");
  const heading = el("div", "owl-ai-heading");
  const title = el("strong", "owl-ai-title");
  const sub = el("small", "owl-ai-sub");
  heading.append(title, sub);
  const closeBtn = el("button", "owl-ai-close", "✕");
  closeBtn.type = "button";
  const avatar = el("span", "owl-ai-avatar");
  avatar.setAttribute("aria-hidden", "true");
  avatar.append(emblem("owl-ai-avatar-image"));
  const experimentalBadge = el("span", "owl-ai-mode-badge", "EXPERIMENTAL");
  experimentalBadge.setAttribute("role", "status");
  head.append(avatar, heading, experimentalBadge, closeBtn);

  const log = el("div", "owl-ai-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-live", "polite");
  const chips = el("div", "owl-ai-chips");

  const form = el("form", "owl-ai-form");
  form.noValidate = true;
  const input = el("input", "owl-ai-input");
  input.type = "text";
  input.maxLength = MAX_INPUT;
  input.autocomplete = "off";
  const send = el("button", "owl-ai-send");
  send.type = "submit";
  form.append(input, send);
  const note = el("p", "owl-ai-note");

  const runtime = el("div", "owl-ai-runtime");
  const mode = el("select", "owl-ai-runtime-mode");
  for (const value of ["local", "free", "hybrid"]) {
    const option = el("option"); option.value = value; mode.append(option);
  }
  const betaKey = el("input", "owl-ai-runtime-key");
  betaKey.type = "password"; betaKey.autocomplete = "off"; betaKey.maxLength = 47; betaKey.hidden = true;
  const runtimeNote = el("small", "owl-ai-runtime-note");
  runtime.append(mode, betaKey, runtimeNote);
  panel.append(head, runtime, log, chips, form, note);
  root.append(fab, panel);
  document.body.appendChild(root);

  const history: { role: "user" | "assistant"; content: string }[] = [];
  let busy = false;
  let lastSent = 0;
  let controller: AbortController | null = null;
  let greeting: HTMLElement | null = null;

  const t = () => T[currentLang()];
  const rt = () => ({
    en: ["Local", "Cloud FREE (beta)", "Hybrid FREE (beta)", "Processing mode", "Private beta key", "Cloud is unavailable. Local remains available.", "Only the latest question is sent to an approved free cloud provider. Never send secrets.", "Private beta key required or expired."],
    "pt-BR": ["Local", "Nuvem FREE (beta)", "Híbrido FREE (beta)", "Modo de processamento", "Chave beta privada", "Nuvem indisponível. O modo local permanece disponível.", "Só a pergunta atual será enviada a um provedor gratuito aprovado. Não envie segredos.", "Chave beta privada obrigatória ou expirada."],
    es: ["Local", "Nube FREE (beta)", "Híbrido FREE (beta)", "Modo de procesamiento", "Clave beta privada", "Nube no disponible. El modo local sigue disponible.", "Solo se envía la pregunta actual a un proveedor gratuito aprobado. No envíes secretos.", "Clave beta privada requerida o caducada."],
  }[currentLang()]);
  let configured = false;
  function renderRuntime() {
    const r=rt();
    [...mode.options].forEach((option,i)=>{option.textContent=r[i];option.disabled=i>0&&!configured;});
    if(!configured)mode.value="local";
    mode.setAttribute("aria-label",r[3]);
    betaKey.placeholder=r[4]; betaKey.setAttribute("aria-label",r[4]);
    betaKey.hidden=mode.value==="local";
    if(betaKey.hidden)betaKey.value="";
    runtimeNote.textContent=!configured?r[5]:mode.value==="local"?"":r[6];
    runtimeNote.hidden=!runtimeNote.textContent;
  }
  mode.addEventListener("change",renderRuntime);

  function renderStatic(): void {
    const s = t();
    renderRuntime();
    title.textContent = s.title;
    sub.textContent = s.sub;
    fab.setAttribute("aria-label", s.open);
    fab.title = s.open;
    closeBtn.setAttribute("aria-label", s.close);
    panel.setAttribute("aria-label", `${s.title} — ${s.sub}`);
    input.placeholder = s.placeholder;
    input.setAttribute("aria-label", s.placeholder);
    send.textContent = s.send;
    note.textContent = s.note;
    if (greeting) greeting.textContent = s.hello;
    chips.replaceChildren(...s.chips.map((text) => {
      const b = el("button", "owl-ai-chip", text);
      b.type = "button";
      b.addEventListener("click", () => ask(text));
      return b;
    }));
  }

  function addMsg(role: "user" | "bot", text: string): HTMLElement {
    const m = el("div", `owl-ai-msg ${role}`, text);
    log.appendChild(m);
    log.scrollTop = log.scrollHeight;
    return m;
  }

  function setBusy(on: boolean): void {
    busy = on;
    send.disabled = on;
    input.disabled = on;
    mode.disabled = on;
    betaKey.disabled = on;
    log.setAttribute("aria-busy", String(on));
    if (!on) input.focus();
  }

  async function ask(raw: string): Promise<void> {
    const text = raw.trim().slice(0, MAX_INPUT);
    if (!text || busy || Date.now() - lastSent < 1500) return;
    const processing=mode.value;
    const key=betaKey.value;
    if(processing!=="local"&&!validBetaKey(key)){addMsg("bot",rt()[7]);betaKey.focus();return;}
    lastSent = Date.now();
    chips.hidden = true;
    input.value = "";
    greeting = null;
    addMsg("user", text);
    history.push({ role: "user", content: text });
    const s = t();
    const bubble = addMsg("bot", s.thinking);
    bubble.classList.add("thinking");
    setBusy(true);
    let answer = "";
    controller = new AbortController();
    const timeout = window.setTimeout(() => controller?.abort(), 260000);
    const cloud = async () => {
      const result=await requestCore({project:"owl-ai",mode:"free",lang:currentLang(),prompt:text},key,controller!.signal);
      answer=result.output;
      bubble.classList.remove("thinking");
      bubble.textContent=answer;
      const source=el("small","owl-ai-runtime-source",`FREE · ${result.provider} · ${result.model}`);
      bubble.append(source);
      log.scrollTop=log.scrollHeight;
    };
    try {
      if(processing==="free")await cloud();
      else {
      try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ lang: currentLang(), messages: history.slice(-MAX_HISTORY) }),
      });
      if (!res.ok || !res.body) {
        const kind = res.status === 429 ? "rate" : res.status === 503 ? ((await res.json().catch(() => ({}))).error === "busy" ? "busy" : "offline") : "error";
        throw new Error(kind);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const data = line.slice(5).trim();
          if (!data || data === "[DONE]") continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed?.error) throw new Error(parsed.error === "busy" ? "busy" : "offline");
            const delta = parsed?.choices?.[0]?.delta?.content;
            if (typeof delta === "string" && delta) {
              answer += delta;
              bubble.classList.remove("thinking");
              bubble.textContent = answer;
              log.scrollTop = log.scrollHeight;
            }
          } catch (e) { if (e instanceof Error && (e.message === "busy" || e.message === "offline")) throw e; /* ignore a partial or non-JSON line */ }
        }
      }
      if (!answer.trim()) throw new Error("error");
      } catch (localError) {
        // Fallback only on confirmed local unavailability, without partial output. Never on auth/rate/abort.
        if(processing!=="hybrid"||answer||controller?.signal.aborted||!(localError instanceof Error)||localError.message!=="offline")throw localError;
        await cloud();
      }
      }
      history.push({ role: "assistant", content: answer.trim() });
    } catch (err) {
      const kind = err instanceof Error ? err.message : "error";
      const s2 = t();
      const msg = kind === "auth" ? rt()[7] : kind === "rate" ? s2.rate : kind === "busy" ? s2.busy : kind === "offline" ? s2.offline : s2.error;
      bubble.classList.remove("thinking");
      bubble.classList.add("error");
      bubble.textContent = answer ? `${answer}\n\n— ${msg}` : msg;
      if (!answer) history.pop(); // drop the failed question so the history stays consistent
      else history.push({ role: "assistant", content: answer.trim() });
    } finally {
      window.clearTimeout(timeout);
      controller = null;
      setBusy(false);
    }
  }

  function setOpen(open: boolean): void {
    panel.hidden = !open;
    root.classList.toggle("open", open);
    fab.setAttribute("aria-expanded", String(open));
    if (open) { void coreConfigured().then(value=>{configured=value;renderRuntime();}); if (!greeting && !history.length) { greeting = addMsg("bot", t().hello); } input.focus(); }
    else { controller?.abort(); betaKey.value=""; mode.value="local"; renderRuntime(); fab.focus(); }
  }

  fab.addEventListener("click", () => setOpen(Boolean(panel.hidden)));
  closeBtn.addEventListener("click", () => setOpen(false));
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  form.addEventListener("submit", (e) => { e.preventDefault(); void ask(input.value); });

  renderStatic();
  new MutationObserver(renderStatic).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
}
