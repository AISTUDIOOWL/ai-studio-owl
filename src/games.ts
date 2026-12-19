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
  /** Legacy home flag; the dedicated Games page displays every entry. */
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
 * Every game on the platform is one entry in this list.
 * To launch a new game: add an object here and a cover in public/images.
 */
const ALL_GAMES: Game[] = [
  {
    id: "ai-world-owl",
    open: true,
    kicker: "FLAGSHIP PROJECT // SURVIVAL",
    title: "WORLD OWL SURVIVAL",
    summary: "Explore an abandoned world, gather resources and survive the night. Available for Windows and Android in public testing.",
    status: "alpha",
    kind: "external",
    url: "/downloads.html?channel=test",
    cover: "games/world-owl-survival.webp",
    home: false,
    meta: ["SURVIVAL", "WINDOWS", "ANDROID"],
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
    home: false,
    meta: ["IDLE RPG"],
  },
  {
    "id": "bomber-idle",
    "open": false,
    "kicker": "GRID BOMBER + IDLE",
    "title": "BOMBER.IDLE",
    "summary": "Send your Operators into the arena, break open chests and develop your team through idle progression. Relaunch in preparation.",
    "status": "soon",
    "kind": "external",
    "url": "",
    "cover": "banner-bomber.webp",
    "home": false,
    "meta": [
      "IDLE GRID FARMING",
      "BROWSER GAME"
    ]
  },
  {
    "id": "slither-idle",
    "open": false,
    "kicker": "SNAKE + IDLE",
    "title": "SLITHER.IDLE",
    "summary": "Collect coins, grow your snake, challenge rivals and let an Auto-Bot play while you are away. Relaunch in preparation.",
    "status": "soon",
    "kind": "external",
    "url": "",
    "cover": "banner-slither.webp",
    "coverPos": "68% 50%",
    "home": false,
    "meta": [
      "SNAKE ARENA",
      "AUTO-BOT IDLE PLAY",
      "BROWSER GAME"
    ]
  },
];

/** What the site uses. Games with open: false are shown as COMING SOON, without a link. */
export const GAMES: Game[] = ALL_GAMES.filter(game => game.id === "ai-world-owl").map((game) => (game.open ? game : { ...game, status: "soon" as const, url: "" }));

/** Returns a safe https address or same-site path, or null when the link is empty or invalid. */
export function safeUrl(raw: string): string | null {
  if (!raw) return null;
  if (/^\/[^/\\]/.test(raw)) return raw; // same-site path such as "/trailer/"
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}
