import "./genesisPortal.css";
import { downloadModel, loadViewer } from "./nftFx";

const base = import.meta.env.BASE_URL;
const decodeTimeoutMs = 30_000;
const releaseGraceMs = 1_500;
type DecodeResult = "ready" | "error" | "timeout" | "cancelled";
let sceneTeardown = Promise.resolve();

const quantumStates = [
  "|0⟩", "|1⟩", "|+⟩", "|−⟩", "|ψ⟩", "|φ⟩", "q₀", "q₁", "q₂",
  "α|0⟩ + β|1⟩", "(|0⟩ + |1⟩)/√2", "(|00⟩ + |11⟩)/√2",
];

function qubits(count: number, rain: boolean): string {
  return Array.from({ length: count }, (_, i) => {
    const state = rain ? quantumStates[i % quantumStates.length] : "";
    return `<i style="--x:${(i * 37 + 9) % 100}%;--y:${(i * 53 + 17) % 100}%;--delay:${i * -.73}s;--glyph-width:${state.length + 1}ch">${state}</i>`;
  }).join("");
}

export function welcomeEmblemMarkup(): string {
  return `
    <div class="welcome-scene" data-scene="emblem" aria-hidden="true">
      <div class="welcome-particles">${qubits(16, false)}</div>
      <img class="scene-fallback" src="${base}images/logo-badge.webp" alt="" decoding="async">
      <div class="scene-model"></div>
    </div>`;
}

export function aeonHologramMarkup(): string {
  return `
    <section class="aeon-hologram" data-scene="aeon" aria-labelledby="aeon-hologram-title">
      <header class="aeon-hologram-head">
        <h3 id="aeon-hologram-title">AEON — THE SUPREME ARCHITECT</h3>
        <details class="aeon-settings">
          <summary aria-label="Hologram graphics settings"><span aria-hidden="true">⚙</span><span class="sr-only">Hologram graphics settings</span></summary>
          <div class="aeon-settings-body">
            <label>Hologram quality <select data-holo-quality>
              <option value="auto">Automatic</option><option value="web">Detailed</option><option value="lite">Lightweight</option><option value="static">Static</option>
            </select></label>
            <label>Glow <input type="range" data-holo-value="glow" min="0" max="100" value="50"></label>
            <label>Opacity <input type="range" data-holo-value="opacity" min="25" max="100" value="86"></label>
            <label>Motion speed <input type="range" data-holo-value="speed" min="0" max="200" value="100"></label>
            <div class="aeon-settings-toggles">
              <label><input type="checkbox" data-holo-effect="scan" checked> Scanner</label>
              <label><input type="checkbox" data-holo-effect="rain" checked> Qubit rain</label>
              <label><input type="checkbox" data-holo-effect="float" checked> Float</label>
              <label><input type="checkbox" data-holo-effect="rotate" checked> Rotation</label>
            </div>
          </div>
        </details>
      </header>
      <div class="aeon-stage" aria-hidden="true">
        <div class="aeon-rain">${qubits(48, true)}</div>
        <div class="aeon-platform"><i></i><i></i><i></i></div>
        <div class="aeon-beam"></div>
        <img class="scene-fallback" src="${base}images/sprite-aeon.webp" alt="" loading="lazy" decoding="async">
        <div class="scene-model"></div>
        <div class="aeon-scanner"></div>
      </div>
    </section>`;
}

function manageViewer(viewer: HTMLElement, source: string) {
  const events = new AbortController();
  let settled = false;
  let finish!: (outcome: DecodeResult) => void;
  let grace: number | undefined;
  const result = new Promise<DecodeResult>((resolve) => {
    finish = (outcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      clearTimeout(grace);
      resolve(outcome);
    };
  });
  const deadline = window.setTimeout(() => finish("timeout"), decodeTimeoutMs);
  const options = { signal: events.signal, once: true };
  viewer.addEventListener("load", () => finish("ready"), options);
  viewer.addEventListener("error", () => finish("error"), options);
  return {
    result,
    async release(): Promise<void> {
      viewer.hidden = true;
      if (!settled) {
        clearTimeout(deadline);
        grace = window.setTimeout(() => finish("cancelled"), releaseGraceMs);
      }
      await result;
      events.abort();
      viewer.remove();
      URL.revokeObjectURL(source);
    },
  };
}

async function mountHologram(root: HTMLElement, host: HTMLElement, file: string, signal: AbortSignal) {
  const { createHologram } = await import("./aeonHologramRenderer.js");
  await sceneTeardown;
  if (signal.aborted) return;
  const blob = await downloadModel(file, signal);
  if (signal.aborted) return;
  const model = await blob.arrayBuffer();
  if (signal.aborted) return;
  const scene = createHologram(root, host, model);
  let cancel!: () => void;
  let deadline: number;
  const result = Promise.race([
    scene.ready.then<DecodeResult, DecodeResult>(() => "ready", () => "error"),
    new Promise<DecodeResult>((resolve) => {
      cancel = () => resolve("cancelled");
      deadline = window.setTimeout(() => resolve("timeout"), decodeTimeoutMs);
    }),
  ]).finally(() => clearTimeout(deadline));
  return {
    result,
    async release() {
      cancel();
      scene.dispose();
    },
  };
}

function makeScene(root: HTMLElement, hologram: boolean) {
  const host = root.querySelector<HTMLElement>(".scene-model")!;
  let requested: string | undefined;
  let operation: AbortController | undefined;
  let viewer: HTMLElement | undefined;
  let closeViewer: (() => Promise<void>) | undefined;
  let readyFile: string | undefined;
  function applyRotation(): void {
    if (!viewer) return;
    viewer.toggleAttribute("auto-rotate", root.dataset.running === "true");
  }

  function release(): void {
    operation?.abort();
    operation = undefined;
    if (closeViewer) sceneTeardown = Promise.all([sceneTeardown, closeViewer()]).then(() => undefined);
    closeViewer = undefined;
    viewer = undefined;
    readyFile = undefined;
  }

  async function mount(file: string, signal: AbortSignal): Promise<DecodeResult> {
    try {
      if (hologram) {
        const resource = await mountHologram(root, host, file, signal);
        if (!resource) return "cancelled";
        if (signal.aborted) {
          await resource.release();
          return "cancelled";
        }
        closeViewer = resource.release;
        return await resource.result;
      }
      await loadViewer();
      await sceneTeardown;
      if (signal.aborted) return "cancelled";
      const Viewer = customElements.get("model-viewer");
      if (!Viewer) return "error";
      const next = new Viewer();
      const blob = await downloadModel(file, signal);
      if (signal.aborted) return "cancelled";
      const cap = matchMedia("(pointer: coarse)").matches ? 1.25 : 1.5;
      const scale = Math.max(1, window.devicePixelRatio / cap);
      next.style.width = next.style.height = `${100 / scale}%`;
      next.style.transform = `scale(${scale})`;
      next.style.transformOrigin = "top left";
      next.setAttribute("loading", "eager");
      next.setAttribute("camera-orbit", "0deg 89deg 103%");
      next.setAttribute("field-of-view", "29deg");
      next.setAttribute("environment-image", `${base}images/portal-desert.hdr`);
      next.setAttribute("exposure", "1.12");
      next.setAttribute("interaction-prompt", "none");
      next.setAttribute("auto-rotate-delay", "0");
      next.setAttribute("rotation-per-second", "5deg");
      const source = URL.createObjectURL(blob);
      const resource = manageViewer(next, source);
      closeViewer = resource.release;
      viewer = next;
      next.setAttribute("src", source);
      host.append(next);
      return await resource.result;
    } catch {
      return signal.aborted ? "cancelled" : "error";
    }
  }

  async function begin(file: string): Promise<void> {
    root.dataset.state = "loading";
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = new AbortController();
      operation = controller;
      const result = await mount(file, controller.signal);
      if (controller.signal.aborted) return;
      operation = undefined;
      if (result === "ready") {
        readyFile = file;
        root.dataset.state = "ready";
        applyRotation();
        return;
      }
      release();
      if (result !== "timeout") break;
    }
    root.dataset.state = "static";
  }

  return {
    select(file?: string, retain = false): void {
      root.dataset.running = String(!!file);
      if (!file) {
        requested = undefined;
        if (retain && readyFile && viewer) {
          viewer.hidden = true;
          applyRotation();
        } else {
          release();
          root.dataset.state = "static";
        }
        return;
      }
      if (file === readyFile && viewer) {
        requested = file;
        viewer.hidden = false;
        applyRotation();
        return;
      }
      if (file === requested) return;
      release();
      requested = file;
      void begin(file);
    },
  };
}

export function initGenesisScenes(): void {
  const emblem = document.querySelector<HTMLElement>('[data-scene="emblem"]');
  const aeon = document.querySelector<HTMLElement>('[data-scene="aeon"]');
  const banner = emblem?.closest(".sp-slide");
  const spotlight = emblem?.closest(".spotlight");
  if (!emblem || !aeon || !banner || !spotlight || !("IntersectionObserver" in window)) return;
  const logoScene = makeScene(emblem, false);
  const aeonScene = makeScene(aeon, true);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: EventTarget & { saveData?: boolean; effectiveType?: string } };
  const graphics = aeon.querySelector<HTMLSelectElement>("[data-holo-quality]")!;
  let logoNear = false;
  let aeonNear = false;
  let pageShown = true;
  const low = () => (nav.deviceMemory ?? 4) <= 4 || (nav.hardwareConcurrency || 4) <= 4 || matchMedia("(pointer: coarse)").matches;

  function sync(): void {
    const allowed = pageShown && !document.hidden && !motion.matches && !!window.WebGL2RenderingContext &&
      !nav.connection?.saveData && !/^(slow-2g|2g)$/.test(nav.connection?.effectiveType ?? "") &&
      !document.body.classList.contains("nft-modal-open");
    const logoOn = allowed && logoNear && banner!.classList.contains("is-active");
    const aeonOn = allowed && aeonNear && !logoOn && graphics.value !== "static";
    const full = graphics.value === "web" || (graphics.value === "auto" && !low());
    aeon!.dataset.lite = String(!full);
    logoScene.select(logoOn ? "owl-emblem-web.glb" : undefined, allowed && logoNear && !aeonOn);
    aeonScene.select(aeonOn ? `aeon-hologram-${full ? "web" : "lite"}.glb` : undefined);
  }

  new IntersectionObserver(([entry]) => {
    logoNear = entry.isIntersecting && entry.intersectionRatio >= 0.08;
    sync();
  }, { threshold: 0.08 }).observe(spotlight);
  new IntersectionObserver(([entry]) => {
    aeonNear = entry.isIntersecting;
    sync();
  }, { rootMargin: "160px 0px" }).observe(aeon);
  const observer = new MutationObserver(sync);
  observer.observe(banner, { attributes: true, attributeFilter: ["class"] });
  observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  nav.connection?.addEventListener("change", sync);
  window.addEventListener("pagehide", () => { pageShown = false; sync(); });
  window.addEventListener("pageshow", () => { pageShown = true; sync(); });
  graphics.addEventListener("change", sync);

  aeon.addEventListener("input", (event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const input = event.target;
    const effect = input.dataset.holoEffect;
    if (effect === "scan" || effect === "rain") aeon.toggleAttribute(`data-no-${effect}`, !input.checked);
    const value = input.dataset.holoValue;
    if (value) {
      const number = Number(input.value);
      if (value === "speed") {
        aeon.style.setProperty("--holo-time", `${1 / Math.max(.1, number / 100)}`);
        aeon.toggleAttribute("data-no-motion", number === 0);
      } else {
        aeon.style.setProperty(`--holo-${value}`, String(number / 100));
      }
    }
  });
}
