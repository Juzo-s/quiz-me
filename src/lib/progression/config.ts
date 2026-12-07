/**
 * Progression formulas (XP, levels, ranks, Elo). Centralised so they can move
 * to `game_settings` later. Nothing in components should hard-code these.
 */

export const XP_CONFIG = {
  /** XP for finishing a solo game, regardless of result. */
  completionXp: 20,
  /** XP per correct answer. */
  perCorrectXp: 10,
  /** Bonus for a perfect game (all answers correct). */
  perfectBonusXp: 40,
  /** XP needed for level n → n+1 is base * n^exponent. */
  levelBase: 100,
  levelExponent: 1.35,
  /** Survival: same base and per-answer XP, capped per run. */
  survivalMaxXp: 400,
} as const;

export function xpForGame(correctAnswers: number, totalQuestions: number): number {
  const perfect = totalQuestions > 0 && correctAnswers === totalQuestions;
  return (
    XP_CONFIG.completionXp +
    correctAnswers * XP_CONFIG.perCorrectXp +
    (perfect ? XP_CONFIG.perfectBonusXp : 0)
  );
}

/** XP for a survival run: no perfect bonus, capped so a long run can't farm a whole level. */
export function xpForSurvival(correctAnswers: number): number {
  return Math.min(XP_CONFIG.survivalMaxXp, XP_CONFIG.completionXp + correctAnswers * XP_CONFIG.perCorrectXp);
}

/** XP needed to go from `level` to `level + 1`. */
export function xpToNext(level: number): number {
  return Math.round(XP_CONFIG.levelBase * Math.pow(level, XP_CONFIG.levelExponent));
}

/** Total XP at which `level` starts (level 1 starts at 0). */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let l = 1; l < Math.max(1, Math.floor(level)); l++) total += xpToNext(l);
  return total;
}

export interface LevelProgress {
  level: number;
  xpIntoLevel: number;
  xpForLevel: number;
  ratio: number;
}

export function levelFromXp(totalXp: number): LevelProgress {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpToNext(level)) {
    remaining -= xpToNext(level);
    level++;
  }
  const xpForLevel = xpToNext(level);
  return { level, xpIntoLevel: remaining, xpForLevel, ratio: remaining / xpForLevel };
}

/* ------------------------------------------------------------------ */
/* Competitive ranks (per theme, driven by MMR only — never by XP).     */
/* ------------------------------------------------------------------ */

export type RankId =
  | "bronze"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "master"
  | "grandmaster"
  | "legend";

export interface RankDef {
  id: RankId;
  name: string;
  minMmr: number;
  /** CSS colour used by the emblem. */
  color: string;
  /** Emblem artwork (transparent PNG). */
  image: string;
}

export const RANKS: readonly RankDef[] = [
  { id: "bronze", name: "Bronze", minMmr: 0, color: "#B7794A", image: "/ranks/bronze.png" },
  { id: "silver", name: "Argent", minMmr: 1100, color: "#A9B4C4", image: "/ranks/silver.png" },
  { id: "gold", name: "Or", minMmr: 1250, color: "#E3B341", image: "/ranks/gold.png" },
  { id: "platinum", name: "Platine", minMmr: 1400, color: "#4FC1B0", image: "/ranks/platinum.png" },
  { id: "diamond", name: "Diamant", minMmr: 1550, color: "#6AA8F7", image: "/ranks/diamond.png" },
  { id: "master", name: "Maître", minMmr: 1700, color: "#A78BFA", image: "/ranks/master.png" },
  { id: "grandmaster", name: "Grand Maître", minMmr: 1850, color: "#F0607A", image: "/ranks/grandmaster.png" },
  { id: "legend", name: "Légende", minMmr: 2000, color: "#EAB308", image: "/ranks/legend.png" },
] as const;

export const ELO_CONFIG = {
  startingMmr: 1000,
  kFactor: 32,
} as const;

export function rankForMmr(mmr: number): RankDef {
  return [...RANKS].reverse().find((r) => mmr >= r.minMmr) ?? RANKS[0];
}

/** Elo update. `result` is 1 for a win, 0.5 for a draw, 0 for a loss. */
export function eloDelta(playerMmr: number, opponentMmr: number, result: 0 | 0.5 | 1): number {
  const expected = 1 / (1 + Math.pow(10, (opponentMmr - playerMmr) / 400));
  return Math.round(ELO_CONFIG.kFactor * (result - expected));
}

/** Account and profile rules. */
export const PROFILE_CONFIG = {
  username: { min: 3, max: 20 },
  password: { min: 8, max: 72 },
  /** Minimum days between two country changes (country drives leaderboards). */
  countryChangeCooldownDays: 30,
  /** Profile photo. The server re-encodes every upload, so only the limits on the way in matter. */
  avatar: {
    /** Largest file the server accepts (bytes). The browser shrinks bigger photos first. */
    maxUploadBytes: 2 * 1024 * 1024,
    /** Largest file the player can pick before the browser shrinks it. */
    maxPickBytes: 15 * 1024 * 1024,
    /** Side of the stored square image (px) and of the browser-side downscale. */
    storedSize: 256,
    clientSize: 768,
    /** Refuse images with more pixels than this (decompression bombs). */
    maxInputPixels: 40_000_000,
    webpQuality: 82,
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"],
  },
} as const;
