import "./genesisPortal.css";
import { downloadModel, loadViewer } from "./nftFx";

const base = import.meta.env.BASE_URL;
const sequenceKey = "aiowl.genesis-portal-seen";

export function genesisPortalMarkup(): string {
  const particles = Array.from({ length: 24 }, (_, i) =>
    `<i style="--x:${(i * 41 + 11) % 100}%;--y:${(i * 67 + 23) % 100}%;--offset:${i * -.47}s;--size:${i % 3 + 1}px"></i>`).join("");
  return `
    <section id="spotlight" class="genesis-portal" aria-labelledby="portal-title">
      <div class="portal-grid">
        <div class="portal-copy">
          <p class="portal-name">THE GENESIS PORTAL</p>
          <p class="portal-eyebrow">THE NEXT EVOLUTION</p>
          <h1 id="portal-title">BEYOND THE GRID.</h1>
          <p class="portal-subtitle">Artificial Intelligence. Infinite Worlds.</p>
          <p class="portal-description">A new era of digital creation.</p>
          <div class="portal-actions">
            <a href="#ai-universe" class="portal-primary">EXPLORE THE UNIVERSE</a>
            <a href="#lore" class="portal-secondary" data-bio="orion">MEET ORION</a>
          </div>
          <nav class="portal-links" aria-label="Explore AI Studio Owl">
            <a href="#games">AI WORLD OWL</a><a href="#roadmap">OWL_AI</a><a href="#nfts">GENESIS COLLECTION</a>
          </nav>
        </div>
        <div class="portal-scene" aria-hidden="true">
          <div class="portal-haze"></div>
          <div class="portal-rings"><i></i><i></i><i></i></div>
          <div class="portal-particles">${particles}</div>
          <img class="portal-poster" src="${base}images/sprite-orion.webp" alt="" decoding="async">
          <img class="portal-crest" src="${base}images/logo-badge.webp" alt="" decoding="async">
          <div class="portal-model"></div>
        </div>
      </div>
    </section>`;
}

type PortalViewer = HTMLElement & {
  availableAnimations: string[];
  animationName: string;
  play(): void;
};

function wait(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const timer = window.setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
  });
}

export function initGenesisPortal(): void {
  const root = document.querySelector<HTMLElement>(".genesis-portal");
  if (!root || !("IntersectionObserver" in window)) return;
  const stage = root.querySelector<HTMLElement>(".portal-model")!;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const budget = navigator as Navigator & { deviceMemory?: number; connection?: EventTarget & { saveData?: boolean; effectiveType?: string } };
  const lowBudget = () => motion.matches || budget.connection?.saveData ||
    /^(slow-2g|2g|3g)$/.test(budget.connection?.effectiveType ?? "") ||
    (budget.deviceMemory ?? 4) <= 2 || (navigator.hardwareConcurrency || 4) <= 2;
  let visible = false;
  let navigating = false;
  let failed = false;
  let started = false;
  let active: AbortController | undefined;
  let teardown = Promise.resolve();
  let stopViewer: (() => Promise<void>) | undefined;
  try { started = sessionStorage.getItem(sequenceKey) === "1"; } catch { /* Storage is optional. */ }

  function applyLight(viewer: HTMLElement): void {
    const desert = document.documentElement.dataset.theme === "desert";
    viewer.setAttribute("environment-image", `${base}images/portal-${desert ? "desert" : "neon"}.hdr`);
    viewer.setAttribute("exposure", desert ? "1.05" : "1.15");
  }

  function release(): Promise<void> {
    if (stopViewer) {
      teardown = stopViewer();
      stopViewer = undefined;
    }
    root!.removeAttribute("data-model");
    return teardown;
  }

  async function mount(file: string, mode: "emblem" | "orion", signal: AbortSignal): Promise<boolean> {
    try {
      await loadViewer();
      await teardown;
      if (signal.aborted) return false;
      const Viewer = customElements.get("model-viewer");
      if (!Viewer) return false;
      // Construct explicitly so an unavailable WebGL context fails before the model transfer.
      const viewer = new Viewer() as PortalViewer;
      const model = await downloadModel(file, signal);
      if (signal.aborted) return false;
      // Scale the portal canvas independently of the shared collection renderer.
      const cap = matchMedia("(pointer: coarse)").matches ? 1.25 : 1.5;
      const scale = Math.max(1, window.devicePixelRatio / cap);
      viewer.style.width = viewer.style.height = `${100 / scale}%`;
      viewer.style.transform = `scale(${scale})`;
      viewer.style.transformOrigin = "top left";
      const source = URL.createObjectURL(model);
      viewer.setAttribute("src", source);
      viewer.setAttribute("loading", "eager");
      viewer.setAttribute("camera-orbit", mode === "orion" ? "0deg 84deg 104%" : "0deg 89deg 103%");
      viewer.setAttribute("field-of-view", mode === "orion" ? "32deg" : "31deg");
      viewer.setAttribute("auto-rotate", "");
      viewer.setAttribute("auto-rotate-delay", "0");
      viewer.setAttribute("rotation-per-second", mode === "orion" ? "5deg" : "11deg");
      viewer.setAttribute("interaction-prompt", "none");
      applyLight(viewer);
      let settled = false;
      const result = new Promise<boolean>((resolve) => {
        const done = (ok: boolean) => { settled = true; resolve(ok); };
        viewer.addEventListener("load", () => done(true), { once: true });
        viewer.addEventListener("error", () => done(false), { once: true });
      });
      stopViewer = async () => {
        viewer.hidden = true;
        if (!settled) await result;
        viewer.remove();
        URL.revokeObjectURL(source);
      };
      stage.append(viewer);
      const ok = await result;
      if (signal.aborted) return false;
      if (!ok) {
        await release();
        return false;
      }
      if (mode === "orion") {
        const idle = viewer.availableAnimations.find((name) => /^idle(?:\b|_)/i.test(name));
        if (idle) {
          viewer.animationName = idle;
          viewer.play();
        }
      }
      root!.dataset.model = mode;
      return true;
    } catch {
      return false;
    }
  }

  function reduceEffects(signal: AbortSignal): void {
    let start = 0;
    let frames = 0;
    function sample(now: number): void {
      if (signal.aborted) return;
      start ||= now;
      if (now - start < 1350) {
        frames++;
        requestAnimationFrame(sample);
      } else if (frames < 35) {
        root!.dataset.budget = "low";
      }
    }
    requestAnimationFrame(sample);
  }

  async function play(controller: AbortController): Promise<void> {
    const { signal } = controller;
    await wait(450, signal);
    if (signal.aborted) return;
    if (!started) {
      started = true;
      try { sessionStorage.setItem(sequenceKey, "1"); } catch { /* Keep the in-memory flag. */ }
      root!.dataset.phase = "emblem";
      if (await mount("owl-emblem-web.glb", "emblem", signal)) {
        await wait(1250, signal);
        if (signal.aborted) return;
        root!.dataset.phase = "activation";
        await wait(240, signal);
        if (signal.aborted) return;
        await release();
      }
    }
    if (signal.aborted) return;
    root!.dataset.phase = "orion";
    const ok = await mount("orion.glb", "orion", signal);
    if (signal.aborted) return;
    if (ok) reduceEffects(signal);
    else {
      failed = true;
      root!.dataset.phase = "static";
      controller.abort();
    }
  }

  function sync(): void {
    const reduced = lowBudget();
    if (reduced) root!.dataset.budget = "low";
    const enabled = visible && !navigating && !document.hidden && !reduced &&
      !failed && !!window.WebGL2RenderingContext && !document.body.classList.contains("nft-modal-open");
    root!.dataset.paused = String(!enabled);
    if (enabled && !active) {
      active = new AbortController();
      void play(active);
    } else if (!enabled && active) {
      active.abort();
      active = undefined;
      void release();
      root!.dataset.phase = "static";
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.08;
    if (!visible) navigating = false;
    sync();
  }, { threshold: 0.08 }).observe(root);
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  new MutationObserver(() => {
    const viewer = stage.querySelector<HTMLElement>("model-viewer:not([hidden])");
    if (viewer) applyLight(viewer);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  motion.addEventListener("change", sync);
  budget.connection?.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", () => {
    active?.abort();
    active = undefined;
    void release();
  });
  window.addEventListener("pageshow", sync);
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || !event.target.closest("a[href^='#']")) return;
    if (event instanceof MouseEvent && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    navigating = true;
    sync();
  });
  root.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || root.dataset.paused === "true" || root.dataset.budget === "low") return;
    const rect = root.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    root.style.setProperty("--portal-x", `${x * 13}px`);
    root.style.setProperty("--portal-y", `${y * 10}px`);
    const viewer = stage.querySelector("model-viewer:not([hidden])");
    if (root.dataset.model === "orion") viewer?.setAttribute("camera-orbit", `${x * 12}deg ${84 + y * 6}deg 104%`);
  });
  root.addEventListener("pointerleave", () => {
    root.style.removeProperty("--portal-x");
    root.style.removeProperty("--portal-y");
    if (root.dataset.model === "orion") stage.querySelector("model-viewer:not([hidden])")?.setAttribute("camera-orbit", "0deg 84deg 104%");
  });
}
