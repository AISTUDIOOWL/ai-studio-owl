export type GameStatus = "experiment" | "alpha" | "prototype" | "live" | "soon";
/** 'external' opens another site in a new tab. 'local' is playable on this page. */
export type GameKind = "external" | "local";

export interface Game {
  id: string;
  kicker: string;
  title: string;
  summary: string;
  status: GameStatus;
  kind: GameKind;
  /** Public https address (external games only). Leave "" until it is ready to link. */
  url: string;
  /** Cover image file inside public/images. When empty, the card shows a generated illustration. */
  cover?: string;
  /** Optional CSS object-position for the cover (e.g. "68% 50%") to keep the focal point visible when cropped. */
  coverPos?: string;
  meta: string[];
  /**
   * PLAY SWITCH. false (or missing) = "COMING SOON": no play button, nobody can launch it from the site.
   * true = released: the real status and link below are used.
   */
  open?: boolean;
  /** true = card appears on the home page. false/omitted = only on the GAMES tab (#arcade). */
  home?: boolean;
}

export const STATUS_LABEL: Record<GameStatus, string> = {
  experiment: "EXPERIMENT",
  alpha: "PROTOTYPE — ALPHA TEST",
  prototype: "PROTOTYPE",
  live: "LIVE",
  soon: "COMING SOON",
};

/**
 * Paste the public address of the Slither.Idle site here (https only),
 * for example "https://slitheridle.example.com".
 * While it is empty, the card shows "LINK COMING SOON" instead of a play button.
 */
export const SLITHER_IDLE_URL = "/slither-idle/";

/** OWL: Gridbreakers, hosted on this same site (files live in public/gridbreakers/). The old /rpg.html redirects here. */
export const GRIDBREAKERS_URL = "/gridbreakers/index.html";

/** Bomber Idle, hosted on this same site (files live in public/bomber-idle/). */
export const BOMBER_IDLE_URL = "/bomber-idle/";

/**
 * Every game on the platform is one entry in this list.
 * To launch a new game: add an object here, and (for artwork) a case in artFor() in main.ts.
 */
const ALL_GAMES: Game[] = [
  {
    id: "ai-world-owl",
    open: true,
    kicker: "FLAGSHIP PROJECT // ACTION RPG",
    title: "AI WORLD OWL",
    summary: "Explore a fantasy world in the AI STUDIO OWL action RPG prototype.",
    status: "alpha",
    kind: "external",
    url: "https://ai-world-owl.vercel.app/",
    cover: "games/ai-world-owl.webp",
    home: true,
    meta: ["ACTION RPG"],
  },
  {
    id: "owl-gridbreakers",
    open: true,
    kicker: "TACTICAL IDLE RPG",
    title: "OWL GRIDBREAKERS",
    summary: "Assemble your party and take on tactical battles across the Grid.",
    status: "alpha",
    kind: "external",
    url: "https://owl-gridbreakers.vercel.app/",
    cover: "games/owl-gridbreakers.webp",
    home: true,
    meta: ["IDLE RPG"],
  },
];

/** What the site uses. Games with open: false are shown as COMING SOON, without a link. */
export const GAMES: Game[] = ALL_GAMES.map((game) => (game.open ? game : { ...game, status: "soon" as const, url: "" }));

/** Returns a safe https address or same-site path, or null when the link is empty or invalid. */
export function safeUrl(raw: string): string | null {
  if (!raw) return null;
  if (/^\/[^/\\]/.test(raw)) return raw; // same-site path such as "/gridbreakers/"
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}
