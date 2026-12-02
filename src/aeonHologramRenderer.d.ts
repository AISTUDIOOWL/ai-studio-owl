export function createHologram(root: HTMLElement, host: HTMLElement, buffer: ArrayBuffer): {
  ready: Promise<void>;
  dispose(): void;
};
