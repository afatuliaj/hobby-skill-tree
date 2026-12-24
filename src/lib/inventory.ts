export type CosmeticSlot =
  | "aura"
  | "backdrop"
  | "rail"
  | "clickEffect"
  | "medallion";

export interface InventoryItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  requiredSeals: number;
  swatch: string;
}

export interface EquippedCosmetics {
  aura: string;
  backdrop: string;
  rail: string;
  clickEffect: string;
  medallion: string;
}

export const DEFAULT_EQUIPPED: EquippedCosmetics = {
  aura: "default",
  backdrop: "default",
  rail: "default",
  clickEffect: "default",
  medallion: "default",
};

export const COSMETIC_SLOT_LABELS: Record<CosmeticSlot, string> = {
  aura: "Ambient Aura",
  backdrop: "Backdrop Grid",
  rail: "Branch Rails",
  clickEffect: "Avatar Click Effect",
  medallion: "Medallion Style",
};

/**
 * 20 cosmetic unlocks earned one per Mastery Seal (total Boss Squares across all branches: 1..20).
 * Interleaved across all 5 categories so every new Mastery Seal unlocks a distinct upgrade.
 */
export const INVENTORY_CATALOG: readonly InventoryItem[] = [
  {
    id: "aura-gold-embers",
    slot: "aura",
    name: "Gold Embers",
    description: "Warm gilded embers drifting across the obsidian field",
    requiredSeals: 1,
    swatch: "#e0bc64",
  },
  {
    id: "backdrop-starfield",
    slot: "backdrop",
    name: "Starfield Constellations",
    description: "Fine starfield dust with subtle constellation links",
    requiredSeals: 2,
    swatch: "#9cb8e0",
  },
  {
    id: "rail-plasma",
    slot: "rail",
    name: "Neon Plasma Conduit",
    description: "Luminous high-energy core along every active branch rail",
    requiredSeals: 3,
    swatch: "#6bb4ff",
  },
  {
    id: "aura-silver-wolf",
    slot: "aura",
    name: "Silver Wolf Frost",
    description: "Cool platinum-ice mist and crisp frost motes",
    requiredSeals: 4,
    swatch: "#c7d8eb",
  },
  {
    id: "click-shockwave",
    slot: "clickEffect",
    name: "Witcher Sign Shockwave",
    description: "Expanding octagonal arcane shockwave on avatar click",
    requiredSeals: 5,
    swatch: "#7dd3fc",
  },
  {
    id: "backdrop-radar",
    slot: "backdrop",
    name: "Radar Pulse Rings",
    description: "Faint concentric radial rings centred on your medallion",
    requiredSeals: 6,
    swatch: "#6384a8",
  },
  {
    id: "aura-crimson",
    slot: "aura",
    name: "Crimson Alchemy",
    description: "Deep Witcher ruby atmospheric glow and embers",
    requiredSeals: 7,
    swatch: "#d4596a",
  },
  {
    id: "rail-schematic",
    slot: "rail",
    name: "Dashed Schematic Rails",
    description: "Crisp technical dashed PCB trace lines on branches",
    requiredSeals: 8,
    swatch: "#94a3b8",
  },
  {
    id: "medallion-dual-halo",
    slot: "medallion",
    name: "Dual Halo Crown",
    description: "Counter-rotating gilded geometric halo rings on the hub",
    requiredSeals: 9,
    swatch: "#f0d386",
  },
  {
    id: "aura-emerald",
    slot: "aura",
    name: "Emerald Matrix",
    description: "Deep emerald haze with bright phosphor particles",
    requiredSeals: 10,
    swatch: "#52c484",
  },
  {
    id: "backdrop-topo",
    slot: "backdrop",
    name: "Topographic Contours",
    description: "Architectural curved contour bands across the canvas",
    requiredSeals: 11,
    swatch: "#687a8f",
  },
  {
    id: "rail-filigree",
    slot: "rail",
    name: "Gilded Filigree Rails",
    description: "Ornate gold trim accenting all unlocked branch rails",
    requiredSeals: 12,
    swatch: "#e5c36b",
  },
  {
    id: "click-lightning",
    slot: "clickEffect",
    name: "Branch Lightning Arcs",
    description: "Electric surge pulses racing down every active branch on click",
    requiredSeals: 13,
    swatch: "#93c5fd",
  },
  {
    id: "aura-violet",
    slot: "aura",
    name: "Violet Nebula",
    description: "Arcane amethyst glow and floating stardust",
    requiredSeals: 14,
    swatch: "#b282e8",
  },
  {
    id: "backdrop-blueprint",
    slot: "backdrop",
    name: "Blueprint Crosshairs",
    description: "Precision drafting crosshairs at major grid intersections",
    requiredSeals: 15,
    swatch: "#7896b8",
  },
  {
    id: "medallion-scanlines",
    slot: "medallion",
    name: "Holographic Scanlines",
    description: "Subtle CRT scanline shimmer over your pixel portrait",
    requiredSeals: 16,
    swatch: "#7dd3fc",
  },
  {
    id: "rail-pulse",
    slot: "rail",
    name: "Energy Pulse Conduits",
    description: "Continuous travelling light pulses across every lit branch",
    requiredSeals: 17,
    swatch: "#a7f3d0",
  },
  {
    id: "aura-eclipse",
    slot: "aura",
    name: "Solar Eclipse",
    description: "Pure pitch-black void with warm amber corona edge glow",
    requiredSeals: 18,
    swatch: "#f59e0b",
  },
  {
    id: "click-coins",
    slot: "clickEffect",
    name: "8-Bit Gold Coin Shower",
    description: "Pixel gold coins erupting outward when clicking your portrait",
    requiredSeals: 19,
    swatch: "#fbbf24",
  },
  {
    id: "medallion-prismatic",
    slot: "medallion",
    name: "Prismatic Astral Rim",
    description: "Iridescent spectral metallic rim around the central octagon",
    requiredSeals: 20,
    swatch: "#c084fc",
  },
] as const;

export const EQUIPPED_STORAGE_KEY = "hst_equipped_cosmetics_v1";

export function loadEquippedCosmetics(totalSeals: number): EquippedCosmetics {
  if (typeof window === "undefined") return { ...DEFAULT_EQUIPPED };
  try {
    const raw = window.localStorage.getItem(EQUIPPED_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_EQUIPPED };
    const parsed = JSON.parse(raw) as Partial<EquippedCosmetics>;
    const sanitized: EquippedCosmetics = { ...DEFAULT_EQUIPPED };

    for (const slot of Object.keys(DEFAULT_EQUIPPED) as CosmeticSlot[]) {
      const candidate = parsed[slot];
      if (!candidate || candidate === "default") {
        sanitized[slot] = "default";
        continue;
      }
      const item = INVENTORY_CATALOG.find(
        (entry) => entry.id === candidate && entry.slot === slot
      );
      if (item && totalSeals >= item.requiredSeals) {
        sanitized[slot] = item.id;
      }
    }
    return sanitized;
  } catch {
    return { ...DEFAULT_EQUIPPED };
  }
}

export function saveEquippedCosmetics(equipped: EquippedCosmetics): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EQUIPPED_STORAGE_KEY, JSON.stringify(equipped));
  } catch {
    // Ignore storage write errors in restricted iframes
  }
}
