export interface Nft {
  id: string;
  kicker: string;
  name: string;
  role: string;
  tier: string;
  price?: string;
  imageSize?: readonly [width: number, height: number];
  image: string; // file inside public/images
  model: string; // 3D model (.glb) inside public/models
  alt: string;
  /** Optional highlight for the top rarities. */
  accent?: "gold";
}

/** Collection preview. To add a card, drop the image in public/images, the 3D model in public/models and add an entry here. */
const DIVINE_NFTS: Nft[] = [
  { id: "orion", kicker: "01 / DIVINE", name: "ORION", role: "SUPREME DIVINITY", tier: "DIVINE NFT", price: "ETERNAL", image: "nft-orion.webp", model: "orion.glb", alt: "Orion — Divine NFT card: a golden and silver winged owl guardian holding the Primordial Data-Staff", accent: "gold" },
  { id: "aeon", kicker: "02 / ANCESTRAL", name: "AEON", role: "GRID ARCHITECT // PRIMORDIAL", tier: "ANCESTRAL NFT", price: "1 SOL", image: "nft-aeon.webp", model: "aeon.glb", alt: "Aeon, Grid Architect — Ancestral NFT card: a cyan winged owl construct holding two glowing staves", accent: "gold" },
];

const OPERATOR_NFTS: Nft[] = [
  { id: "jax", name: "JAX", role: "STREET SAMURAI" },
  { id: "kira", name: "KIRA", role: "SLEEK ROGUE" },
  { id: "titan", name: "TITAN", role: "HEAVY PILOT" },
  { id: "kai", name: "KAI", role: "TECHNO-STALKER" },
  { id: "lyra", name: "LYRA", role: "BIO-MECHANIC" },
  { id: "vex", name: "VEX", role: "NEURAL HACKER" },
].map(({ id, name, role }) => ({
  id,
  name,
  role,
  kicker: "OPERATOR",
  tier: "OPERATOR",
  image: `nft-${id}.webp`,
  imageSize: [896, 1200],
  model: `${id}.glb`,
  alt: `Genesis Operator NFT card: ${name}`,
}));

export const NFT_COLLECTIONS = [
  { id: "divine", label: "DIVINE COLLECTION", cards: DIVINE_NFTS },
  { id: "operator", label: "OPERATOR COLLECTION", cards: OPERATOR_NFTS },
] as const;

export const NFTS = NFT_COLLECTIONS.flatMap(({ cards }) => cards);
