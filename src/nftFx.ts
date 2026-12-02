import { NFTS } from "./nfts";
import { track } from "./analytics";

const modelUrl = (file: string) => `${import.meta.env.BASE_URL}models/${file}`;

export async function downloadModel(file: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(modelUrl(file), { signal });
  if (!response.ok) throw new Error(`Model download failed (${response.status})`);

  const model = await response.blob();
  if (model.size < 20) throw new Error("Incomplete GLB");
  const header = new DataView(await model.slice(0, 20).arrayBuffer());
  const magic = 0x46546c67; // glTF
  const jsonChunk = 0x4e4f534a; // JSON
  if (
    header.getUint32(0, true) !== magic ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== model.size ||
    header.getUint32(12, true) > model.size - 20 ||
    header.getUint32(16, true) !== jsonChunk
  ) throw new Error("Invalid GLB header");
  return model;
}

/** Pointer tilt + foil glare on the NFT cards. Only for fine pointers and when the visitor has not asked for less motion. */
function initTilt(): void {
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!canHover || reduced) return;

  document.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
    const glare = card.querySelector<HTMLElement>(".nft-glare");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateX(${(0.5 - py) * 12}deg) rotateY(${(px - 0.5) * 12}deg) translateY(-6px)`;
      if (glare) glare.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, #ffffff55 0%, #ffffff0d 45%, transparent 70%)`;
    });
    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
      if (glare) glare.style.background = "";
    });
  });
}

let viewerLoaded: Promise<unknown> | null = null;
/** Load the renderer on first use. Keep the meshopt decoder for Orion and Aeon. */
export function loadViewer(): Promise<unknown> {
  viewerLoaded ??= import("@google/model-viewer").then(({ ModelViewerElement }) => {
    ModelViewerElement.modelCacheSize = 0;
    ModelViewerElement.meshoptDecoderLocation = `${import.meta.env.BASE_URL}vendor/meshopt_decoder.js`;
  }).catch((error) => {
    viewerLoaded = null;
    throw error;
  });
  return viewerLoaded;
}

function initViewer(): void {
  const overlay = document.createElement("div");
  overlay.className = "nft-modal";
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="nft-modal-box" role="dialog" aria-modal="true" aria-labelledby="nftModalTitle">
      <div class="nft-modal-head"><h3 id="nftModalTitle"><span data-viewer-name></span> // <span>3D MODEL</span></h3><button type="button" class="nft-modal-close" aria-label="Close 3D viewer">&times;</button></div>
      <div class="nft-modal-stage"><p class="nft-modal-status" role="status">LOADING 3D MODEL…</p></div>
      <p class="nft-modal-hint">DRAG TO ROTATE // SCROLL OR PINCH TO ZOOM</p>
    </div>`;
  document.body.appendChild(overlay);

  const title = overlay.querySelector<HTMLElement>("[data-viewer-name]")!;
  const stage = overlay.querySelector<HTMLElement>(".nft-modal-stage")!;
  const status = overlay.querySelector<HTMLElement>(".nft-modal-status")!;
  const closeBtn = overlay.querySelector<HTMLButtonElement>(".nft-modal-close")!;
  let opener: HTMLElement | null = null;
  let session = 0;
  let download: AbortController | undefined;
  let releaseModel: (() => void) | undefined;

  function cancelPendingModel(): void {
    download?.abort();
    download = undefined;
    releaseModel?.();
    releaseModel = undefined;
  }

  function showError(): void {
    status.hidden = false;
    status.textContent = "COULD NOT LOAD THE 3D MODEL.";
  }

  function close(): void {
    session++;
    overlay.hidden = true;
    document.body.classList.remove("nft-modal-open");
    cancelPendingModel();
    opener?.focus();
    opener = null;
  }

  async function open(id: string, from: HTMLElement): Promise<void> {
    const nft = NFTS.find((n) => n.id === id);
    if (!nft) return;
    const request = ++session;
    cancelPendingModel();
    const controller = new AbortController();
    download = controller;
    opener = from;
    title.textContent = nft.name;
    status.hidden = false;
    status.textContent = "LOADING 3D MODEL…";
    overlay.hidden = false;
    document.body.classList.add("nft-modal-open");
    closeBtn.focus();
    track("NFT 3D View", { card: nft.id });
    try {
      const [model] = await Promise.all([downloadModel(nft.model, controller.signal), loadViewer()]);
      if (request !== session) return;
      const mv = document.createElement("model-viewer");
      const source = URL.createObjectURL(model);
      mv.setAttribute("src", source);
      mv.setAttribute("alt", `3D model of ${nft.name}`);
      mv.setAttribute("loading", "eager");
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("auto-rotate", "");
      mv.setAttribute("shadow-intensity", "1");
      mv.setAttribute("exposure", "1.1");
      let finished = false;
      function dispose(): void {
        mv.remove();
        URL.revokeObjectURL(source);
      }
      function finish(failed: boolean): void {
        finished = true;
        if (request !== session) {
          dispose();
          return;
        }
        if (failed) {
          dispose();
          releaseModel = undefined;
          showError();
        } else {
          status.hidden = true;
        }
      }
      mv.addEventListener("load", () => finish(false), { once: true });
      mv.addEventListener("error", () => finish(true), { once: true });
      releaseModel = () => {
        if (finished) {
          dispose();
        } else {
          // Let the loader settle before disconnecting so its decoded model is released.
          mv.hidden = true;
          mv.setAttribute("inert", "");
        }
      };
      stage.appendChild(mv);
    } catch {
      controller.abort();
      if (request === session) showError();
    } finally {
      if (download === controller) download = undefined;
    }
  }

  document.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-3d]");
    if (btn?.dataset["3d"]) void open(btn.dataset["3d"], btn);
  });
  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  document.addEventListener("keydown", (e) => {
    if (overlay.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "Tab") { // keep the focus inside the dialog
      const focusable = overlay.querySelectorAll<HTMLElement>("button, model-viewer:not([hidden])");
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    }
  });
}

export function initNftCards(): void {
  initTilt();
  initViewer();
}
