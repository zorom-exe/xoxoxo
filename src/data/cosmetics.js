/**
 * Cosmetics Data Configuration — Rarity-Based Gacha System
 *
 * Skins are organized by rarity tiers:
 *   Common  (60% drop rate) — Toxic vs Radioactive
 *   Rare    (25% drop rate) — Fire vs Water, Sword vs Shield
 *   Epic    (10% drop rate) — Sun vs Moon
 *   Legendary (4% drop rate) — Robot vs Alien
 *   Mythic  (1% drop rate) — Avatar (user profile picture)
 *
 * The "Classic" skin is the default that all players start with (not in the lootbox pool).
 */

// Import all SVG assets
import X1 from "../assets/svg/X.svg";
import X2 from "../assets/svg/X_2.svg";
import X3 from "../assets/svg/X_3.svg";
import X4 from "../assets/svg/X_4.svg";
import X5 from "../assets/svg/X_5.svg";
import X6 from "../assets/svg/X_6.svg";

import O1 from "../assets/svg/O.svg";
import O2 from "../assets/svg/O_2.svg";
import O3 from "../assets/svg/O_3.svg";
import O4 from "../assets/svg/O_4.svg";
import O5 from "../assets/svg/O_5.svg";
import O6 from "../assets/svg/O_6.svg";

// ── Rarity Definitions ────────────────────────────────────────────
export const SKIN_RARITIES = {
  COMMON: {
    name: "Common",
    color: "#9CA3AF",
    glowColor: "#9CA3AF44",
    dropRate: 0.6,
  },
  RARE: {
    name: "Rare",
    color: "#3B82F6",
    glowColor: "#3B82F644",
    dropRate: 0.25,
  },
  EPIC: {
    name: "Epic",
    color: "#8B5CF6",
    glowColor: "#8B5CF644",
    dropRate: 0.1,
  },
  LEGENDARY: {
    name: "Legendary",
    color: "#F59E0B",
    glowColor: "#F59E0B44",
    dropRate: 0.04,
  },
  MYTHIC: {
    name: "Mythic",
    color: "#EF4444",
    glowColor: "#EF444444",
    dropRate: 0.01,
  },
};

// ── Duplicate Sell-Back Values (coins) ────────────────────────────
export const DUPLICATE_VALUES = {
  COMMON: 15,
  RARE: 30,
  EPIC: 60,
  LEGENDARY: 150,
  MYTHIC: 300,
};

// ── Lootbox Cost ──────────────────────────────────────────────────
export const LOOTBOX_COST = 100;

// ── Skin Catalog ──────────────────────────────────────────────────
// id:1 (Classic) is the starter skin — everyone owns it, it's never in the lootbox.
// ids 2-7 are gacha-obtainable skins.
export const SKINS = [
  {
    id: 1,
    name: "Classic",
    rarity: null,
    xLabel: "X",
    oLabel: "O",
    X: X1,
    O: O1,
    isDefault: true,
    colors: {
      xColor: "#FF0000",
      oColor: "#0066FF",
      xRain: "#FF000044",
      oRain: "#0066FF44",
      xBg: "#0a0000",
      oBg: "#00000a",
    },
  },
  {
    id: 2,
    name: "Toxic vs Radioactive",
    rarity: "COMMON",
    xLabel: "Toxic",
    oLabel: "Radioactive",
    X: X2,
    O: O2,
    isDefault: false,
    colors: {
      xColor: "#39FF14",
      oColor: "#FFE600",
      xRain: "#39FF1444",
      oRain: "#FFE60044",
      xBg: "#000a00",
      oBg: "#0a0a00",
    },
  },
  {
    id: 3,
    name: "Fire vs Water",
    rarity: "RARE",
    xLabel: "Fire",
    oLabel: "Water",
    X: X3,
    O: O3,
    isDefault: false,
    colors: {
      xColor: "#FF6600",
      oColor: "#0077BE",
      xRain: "#FF660044",
      oRain: "#0077BE44",
      xBg: "#0a0300",
      oBg: "#000408",
    },
  },
  {
    id: 4,
    name: "Sword vs Shield",
    rarity: "RARE",
    xLabel: "Sword",
    oLabel: "Shield",
    X: X4,
    O: O4,
    isDefault: false,
    colors: {
      xColor: "#8C8C8C",
      oColor: "#6B8EA0",
      xRain: "#8C8C8C44",
      oRain: "#6B8EA044",
      xBg: "#050505",
      oBg: "#030507",
    },
  },
  {
    id: 5,
    name: "Sun vs Moon",
    rarity: "EPIC",
    xLabel: "Sun",
    oLabel: "Moon",
    X: X5,
    O: O5,
    isDefault: false,
    colors: {
      xColor: "#DC143C",
      oColor: "#C0C0C0",
      xRain: "#DC143C44",
      oRain: "#C0C0C044",
      xBg: "#0a0002",
      oBg: "#060606",
    },
  },
  {
    id: 6,
    name: "Robot vs Alien",
    rarity: "LEGENDARY",
    xLabel: "Robot",
    oLabel: "Alien",
    X: X6,
    O: O6,
    isDefault: false,
    colors: {
      xColor: "#1E90FF",
      oColor: "#39FF14",
      xRain: "#1E90FF44",
      oRain: "#39FF1444",
      xBg: "#000510",
      oBg: "#000a00",
    },
  },
  {
    id: 7,
    name: "Avatar",
    rarity: "MYTHIC",
    xLabel: "You",
    oLabel: "You",
    X: null,
    O: null,
    isDefault: false,
    colors: {
      xColor: "#FFD700",
      oColor: "#FFD700",
      xRain: "#FFD70044",
      oRain: "#FFD70044",
      xBg: "#0a0800",
      oBg: "#0a0800",
    },
  },
];

// ── Lootbox Pool (excludes the default Classic skin) ──────────────
export const LOOTBOX_POOL = SKINS.filter((s) => !s.isDefault);

// ── Helper Functions ──────────────────────────────────────────────

/**
 * Get a skin by its ID
 */
export function getSkinById(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}

/**
 * Roll a random skin from the lootbox pool based on rarity drop rates.
 * Uses weighted random selection.
 * @returns {object} The rolled skin object
 */
export function rollLootbox() {
  // First, roll the rarity
  const rand = Math.random();
  let cumulative = 0;
  let rolledRarity = "COMMON";

  for (const [rarity, config] of Object.entries(SKIN_RARITIES)) {
    cumulative += config.dropRate;
    if (rand <= cumulative) {
      rolledRarity = rarity;
      break;
    }
  }

  // Get all skins of this rarity
  const skinsOfRarity = LOOTBOX_POOL.filter((s) => s.rarity === rolledRarity);

  // If no skins exist for this rarity (shouldn't happen), fall back to common
  if (skinsOfRarity.length === 0) {
    const commons = LOOTBOX_POOL.filter((s) => s.rarity === "COMMON");
    return commons[Math.floor(Math.random() * commons.length)];
  }

  // Pick a random skin from the rarity pool
  return skinsOfRarity[Math.floor(Math.random() * skinsOfRarity.length)];
}

/**
 * Generate the full spinner strip for the lootbox animation.
 * Creates ~40 items with proper rarity distribution, then places the
 * winning skin at a specific index near the end.
 *
 * @param {object} winningSkin - The pre-rolled winning skin
 * @param {number} totalItems - Total items in the strip (default 40)
 * @returns {object[]} Array of skin objects for the spinner strip
 */
export function generateSpinnerStrip(winningSkin, totalItems = 40) {
  const strip = [];
  const winIndex = totalItems - 6; // The winning item lands near the end

  for (let i = 0; i < totalItems; i++) {
    if (i === winIndex) {
      strip.push(winningSkin);
    } else {
      // Fill with random skins based on rarity distribution
      strip.push(rollLootbox());
    }
  }

  return { strip, winIndex };
}

/**
 * Check if a skin is a duplicate (player already owns it)
 * @param {number} skinId - Skin ID to check
 * @param {number[]} inventory - Array of owned skin IDs
 * @returns {boolean}
 */
export function isDuplicate(skinId, inventory) {
  return inventory.includes(skinId);
}

/**
 * Get the duplicate sell-back value for a skin
 * @param {object} skin - Skin object
 * @returns {number} Coins received for the duplicate
 */
export function getDuplicateValue(skin) {
  if (!skin.rarity) return 0;
  return DUPLICATE_VALUES[skin.rarity] || 0;
}

// ── Coin Economy Constants ────────────────────────────────────────
export const COINS_PER_WIN = 30;
export const COINS_PER_DRAW = 20;
export const COINS_PER_LOSS = 10;
export const COINS_PER_INTERVAL = 1; // Coins per time interval
export const COIN_INTERVAL_SECONDS = 30; // Seconds per coin tick

// ── Legacy Compat (getCosmeticById alias) ─────────────────────────
export const getCosmeticById = getSkinById;
