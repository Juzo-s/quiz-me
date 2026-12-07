"use client";

import { useSyncExternalStore } from "react";
import { levelFromXp } from "@/lib/progression/config";

/**
 * Guest progression kept in the browser (Phase 1 only).
 *
 * Scores and XP come from the server's game summary; this store just remembers
 * them locally until accounts and the database arrive in Phase 2, where the
 * same data moves to `matches`, `user_statistics` and `user_theme_statistics`.
 */

export interface GameRecord {
  gameId: string;
  themeId: string;
  themeSlug: string;
  /** Older records have no survival runs; a missing mode means solo. */
  mode: "solo" | "survival";
  score: number;
  correct: number;
  total: number;
  xp: number;
  averageResponseTime: number | null;
  playedAt: string;
  questionIds: string[];
}

export interface LocalPlayerState {
  version: 1;
  favorites: string[];
  history: GameRecord[];
}

const KEY = "qm-player-v1";
const EVENT = "qm-player-change";
const EMPTY: LocalPlayerState = { version: 1, favorites: [], history: [] };
const MAX_HISTORY = 200;

let cacheRaw: string | null = null;
let cacheValue: LocalPlayerState = EMPTY;

function read(): LocalPlayerState {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cacheRaw) return cacheValue;
  cacheRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as LocalPlayerState) : EMPTY;
    cacheValue = parsed?.version === 1 ? parsed : EMPTY;
  } catch {
    cacheValue = EMPTY;
  }
  return cacheValue;
}

function write(next: LocalPlayerState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled: progression simply isn't kept */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === KEY && cb();
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function useLocalPlayer(): LocalPlayerState {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

/** True once mounted on the client (local data is unavailable during SSR). */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export const playerActions = {
  toggleFavorite(slug: string) {
    const s = read();
    const favorites = s.favorites.includes(slug)
      ? s.favorites.filter((x) => x !== slug)
      : [slug, ...s.favorites];
    write({ ...s, favorites });
  },
  recordGame(record: GameRecord) {
    const s = read();
    if (s.history.some((g) => g.gameId === record.gameId)) return; // idempotent
    write({ ...s, history: [record, ...s.history].slice(0, MAX_HISTORY) });
  },
  reset() {
    write(EMPTY);
  },
};

/* ------------------------------ selectors ------------------------------ */

export interface ThemeStats {
  games: number;
  xp: number;
  bestScore: number;
  /** Most correct answers in one survival run. */
  survivalBest: number;
  correct: number;
  answered: number;
  lastPlayedAt: string | null;
}

const isSurvival = (g: GameRecord) => g.mode === "survival";

export function themeStats(state: LocalPlayerState, themeId: string): ThemeStats {
  const games = state.history.filter((g) => g.themeId === themeId);
  return {
    games: games.length,
    xp: games.reduce((t, g) => t + g.xp, 0),
    bestScore: games.filter((g) => !isSurvival(g)).reduce((m, g) => Math.max(m, g.score), 0),
    survivalBest: games.filter(isSurvival).reduce((m, g) => Math.max(m, g.correct), 0),
    correct: games.reduce((t, g) => t + g.correct, 0),
    answered: games.reduce((t, g) => t + g.total, 0),
    lastPlayedAt: games[0]?.playedAt ?? null,
  };
}

export function themeLevel(state: LocalPlayerState, themeId: string) {
  return levelFromXp(themeStats(state, themeId).xp);
}

export function globalStats(state: LocalPlayerState) {
  const h = state.history;
  const totalXp = h.reduce((t, g) => t + g.xp, 0);
  const correct = h.reduce((t, g) => t + g.correct, 0);
  const answered = h.reduce((t, g) => t + g.total, 0);
  const timed = h.filter((g) => g.averageResponseTime !== null);
  return {
    games: h.length,
    totalXp,
    level: levelFromXp(totalXp),
    correct,
    answered,
    accuracy: answered ? correct / answered : null,
    averageResponseTime: timed.length
      ? timed.reduce((t, g) => t + g.averageResponseTime!, 0) / timed.length
      : null,
    perfectGames: h.filter((g) => !isSurvival(g) && g.total > 0 && g.correct === g.total).length,
    bestScore: h.filter((g) => !isSurvival(g)).reduce((m, g) => Math.max(m, g.score), 0),
    survivalBest: h.filter(isSurvival).reduce((m, g) => Math.max(m, g.correct), 0),
    themesPlayed: new Set(h.map((g) => g.themeId)).size,
  };
}

export function recentThemeIds(state: LocalPlayerState, limit = 8): string[] {
  const out: string[] = [];
  for (const g of state.history) {
    if (!out.includes(g.themeId)) out.push(g.themeId);
    if (out.length >= limit) break;
  }
  return out;
}

export function recentlySeenQuestions(state: LocalPlayerState, themeId: string, games = 2): string[] {
  return state.history
    .filter((g) => g.themeId === themeId)
    .slice(0, games)
    .flatMap((g) => g.questionIds);
}
