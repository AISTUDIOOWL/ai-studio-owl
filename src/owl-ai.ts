/** OWL_AI chat widget. Talks to /api/owl-ai (streamed SSE) and follows the site language (EN / PT-BR / ES). */
import { coreConfigured, requestCore, validBetaKey } from "./owl-core-client";
import { guideAnswer, recommendedMode } from "./owl-guide";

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
    hello: "Welcome to OWL_AI. Choose a processing mode or explore the offline guide.",
    thinking: "Scanning the grid…", offline: "OWL_AI is offline right now. Please try again later.", busy: "I'm helping other explorers. Try again in a moment.",
    rate: "You're sending messages too fast. Please wait a minute.", error: "Signal lost. Please try again.",
    note: "EXPERIMENTAL BUILD · AI can be wrong. Not financial advice. Never share your seed phrase.",
    chips: ["What is AI STUDIO OWL?", "Which games can I play?", "How do I stay safe with wallets?"],
  },
  "pt-BR": {
    title: "OWL_AI", sub: "Assistente do AI STUDIO OWL", open: "Abrir chat da OWL_AI", close: "Fechar chat", placeholder: "Pergunte à OWL_AI…", send: "Enviar",
    hello: "Bem-vindo à OWL_AI. Escolha um modo de processamento ou explore o guia offline.",
    thinking: "Escaneando a grade…", offline: "A OWL_AI está offline agora. Tente novamente mais tarde.", busy: "Estou ajudando outros exploradores. Tente de novo em instantes.",
    rate: "Você está enviando mensagens rápido demais. Aguarde um minuto.", error: "Sinal perdido. Tente novamente.",
    note: "VERSÃO EXPERIMENTAL · A IA pode errar. Não é conselho financeiro. Nunca compartilhe sua frase-semente.",
    chips: ["O que é o AI STUDIO OWL?", "Quais jogos posso jogar?", "Como me proteger com carteiras?"],
  },
  es: {
    title: "OWL_AI", sub: "Asistente de AI STUDIO OWL", open: "Abrir chat de OWL_AI", close: "Cerrar chat", placeholder: "Pregunta a OWL_AI…", send: "Enviar",
    hello: "Bienvenido a OWL_AI. Elige un modo de procesamiento o explora la guía offline.",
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
  for (const value of ["guide", "local", "free", "hybrid"]) {
    const option = el("option"); option.value = value; mode.append(option);
  }
  const betaKey = el("input", "owl-ai-runtime-key");
  betaKey.type = "password"; betaKey.autocomplete = "off"; betaKey.maxLength = 47; betaKey.hidden = true;
  const runtimeNote = el("small", "owl-ai-runtime-note");
  const statusBar=el("div","owl-ai-status");
  const localStatus=el("span","owl-ai-status-dot");
  const cloudStatus=el("span","owl-ai-status-dot");
  const refreshBtn=el("button","owl-ai-tool");
  refreshBtn.type="button";
  statusBar.append(localStatus,cloudStatus,refreshBtn);
  const toolbar=el("div","owl-ai-toolbar");
  const newBtn=el("button","owl-ai-tool");
  const expandBtn=el("button","owl-ai-tool");
  const stopBtn=el("button","owl-ai-tool");
  for(const b of [newBtn,expandBtn,stopBtn])b.type="button";
  stopBtn.hidden=true;toolbar.append(newBtn,expandBtn,stopBtn);
  runtime.append(statusBar, mode, betaKey, runtimeNote,toolbar);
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
    en: { modes:["Offline guide","Local Qwen","Cloud FREE (beta)","Hybrid FREE (beta)"],processing:"Processing mode",key:"Private beta key",guide:"Fixed site information. No AI request or cloud usage.",local:"Local model is offline. Use the guide or authorized Cloud FREE.",cloud:"Only the current question is sent to an approved free cloud provider. Never send secrets.",auth:"Private beta key required or expired.",online:"Local online",offline:"Local offline",checking:"Checking…",cloudOn:"Cloud configured",cloudOff:"Cloud disabled",refresh:"Refresh",reset:"New chat",expand:"Expand",compact:"Compact",stop:"Stop",stopped:"Request stopped.",source:"OFFLINE GUIDE · fixed information",localSource:"LOCAL · Qwen"},
    "pt-BR": { modes:["Guia offline","Local Qwen","Nuvem FREE (beta)","Híbrido FREE (beta)"],processing:"Modo de processamento",key:"Chave beta privada",guide:"Informações fixas do site. Sem requisição de IA ou uso da nuvem.",local:"Modelo local offline. Use o guia ou a nuvem FREE autorizada.",cloud:"Só a pergunta atual será enviada a um provedor gratuito aprovado. Não envie segredos.",auth:"Chave beta privada obrigatória ou expirada.",online:"Local online",offline:"Local offline",checking:"Verificando…",cloudOn:"Nuvem configurada",cloudOff:"Nuvem desativada",refresh:"Atualizar",reset:"Nova conversa",expand:"Expandir",compact:"Compactar",stop:"Parar",stopped:"Solicitação interrompida.",source:"GUIA OFFLINE · informação fixa",localSource:"LOCAL · Qwen"},
    es: { modes:["Guía offline","Local Qwen","Nube FREE (beta)","Híbrido FREE (beta)"],processing:"Modo de procesamiento",key:"Clave beta privada",guide:"Información fija del sitio. Sin peticiones de IA ni uso de nube.",local:"Modelo local desconectado. Usa la guía o la nube FREE autorizada.",cloud:"Solo se envía la pregunta actual a un proveedor gratuito aprobado. No envíes secretos.",auth:"Clave beta privada requerida o caducada.",online:"Local conectado",offline:"Local desconectado",checking:"Comprobando…",cloudOn:"Nube configurada",cloudOff:"Nube desactivada",refresh:"Actualizar",reset:"Nueva charla",expand:"Ampliar",compact:"Compactar",stop:"Detener",stopped:"Solicitud detenida.",source:"GUÍA OFFLINE · información fija",localSource:"LOCAL · Qwen"}
  }[currentLang()]);
  let configured=false, localOnline=false, checking=false, selected=false;
  let refreshEpoch=0;
  function renderRuntime() {
    const r=rt();
    [...mode.options].forEach((option,i)=>{option.textContent=r.modes[i];option.disabled=i>1&&!configured;});
    if(!configured&&(mode.value==="free"||mode.value==="hybrid")) mode.value=recommendedMode(localOnline);
    mode.setAttribute("aria-label",r.processing);
    betaKey.placeholder=r.key; betaKey.setAttribute("aria-label",r.key);
    betaKey.hidden=mode.value==="local"||mode.value==="guide";
    if(betaKey.hidden)betaKey.value="";
    runtimeNote.textContent=mode.value==="guide"?r.guide:mode.value==="local"?(localOnline?"":r.local):r.cloud;
    runtimeNote.hidden=!runtimeNote.textContent;
    localStatus.textContent=checking?r.checking:localOnline?r.online:r.offline;
    cloudStatus.textContent=checking?r.checking:configured?r.cloudOn:r.cloudOff;
    localStatus.dataset.state=localOnline?"ok":"off";cloudStatus.dataset.state=configured?"ok":"off";
    refreshBtn.textContent=r.refresh;refreshBtn.disabled=checking||busy;
    newBtn.textContent=r.reset;newBtn.disabled=busy;
    expandBtn.textContent=root.classList.contains("expanded")?r.compact:r.expand;
    stopBtn.textContent=r.stop;
  }
  async function refreshStatus() {
    const epoch=++refreshEpoch;
    checking=true;renderRuntime();
    const health=async()=>{try{const r=await fetch(ENDPOINT,{cache:"no-store",signal:AbortSignal.timeout(4000)});return r.ok&&(await r.json()).status==="ok"}catch{return false}};
    const [local,cloud]=await Promise.all([health(),coreConfigured()]);
    if(epoch!==refreshEpoch||panel.hidden)return;
    checking=false;localOnline=local;configured=cloud;
    if(!selected&&!busy)mode.value=recommendedMode(local);
    renderRuntime();
  }
  mode.addEventListener("change",()=>{selected=true;history.length=0;renderRuntime()});
  refreshBtn.addEventListener("click",()=>void refreshStatus());
  expandBtn.addEventListener("click",()=>{root.classList.toggle("expanded");renderRuntime()});
  stopBtn.addEventListener("click",()=>controller?.abort());
  newBtn.addEventListener("click",()=>{if(busy)return;history.length=0;log.replaceChildren();greeting=addMsg("bot",t().hello);chips.hidden=false;input.value="";input.focus()});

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
    stopBtn.hidden=!on;
    mode.disabled = on;
    betaKey.disabled = on;
    log.setAttribute("aria-busy", String(on));
    renderRuntime();
    if (!on && !panel.hidden) input.focus();
  }

  async function ask(raw: string): Promise<void> {
    const text = raw.trim().slice(0, MAX_INPUT);
    if (!text || busy || Date.now() - lastSent < 1500) return;
    const processing=mode.value;
    const key=betaKey.value;
    if(processing!=="local"&&processing!=="guide"&&!validBetaKey(key)){addMsg("bot",rt().auth);betaKey.focus();return;}
    lastSent = Date.now();
    chips.hidden = true;
    input.value = "";
    greeting = null;
    addMsg("user", text);
    if(processing==="guide"){
      const result=addMsg("bot",guideAnswer(text,currentLang()));
      result.append(el("small","owl-ai-runtime-source",rt().source));
      return;
    }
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
      bubble.append(el("small","owl-ai-runtime-source",rt().localSource));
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
      const msg = controller?.signal.aborted ? rt().stopped : kind === "auth" ? rt().auth : kind === "rate" ? s2.rate : kind === "busy" ? s2.busy : kind === "offline" ? s2.offline : s2.error;
      bubble.classList.remove("thinking");
      bubble.classList.add("error");
      if(kind==="offline"&&processing==="local"&&!answer){localOnline=false;mode.value="guide";selected=false;}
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
    if (open) { void refreshStatus(); if (!log.childElementCount) { greeting = addMsg("bot", t().hello); } input.focus(); }
    else { ++refreshEpoch;checking=false;controller?.abort();betaKey.value="";mode.value="guide";selected=false;history.length=0;renderRuntime();fab.focus(); }
  }

  fab.addEventListener("click", () => setOpen(Boolean(panel.hidden)));
  closeBtn.addEventListener("click", () => setOpen(false));
  panel.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  form.addEventListener("submit", (e) => { e.preventDefault(); void ask(input.value); });

  renderStatic();
  new MutationObserver(renderStatic).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
}
