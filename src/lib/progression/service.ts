import "server-only";
import { listThemes } from "@/lib/data";
import { summarize, type SoloSession } from "@/lib/game/engine";
import { isDatabaseEnabled } from "@/lib/supabase/config";
import { frameSrc, titleLabel } from "./cosmetics";
import {
  applyGame, buildView, current, emptyState, findClaimable, rerollDaily,
  type GameFacts, type ProgressContext, type ProgressEvent, type ProgressState, type ProgressView,
} from "./missions";
import * as store from "./store.db";

/**
 * Missions, QP and cosmetics for signed-in players (database mode only).
 * Every number is computed here from server data; the browser only asks to
 * claim a reward by its ref, and the server checks that it is earned.
 */

const MAX_ATTEMPTS = 4;

export function progressionEnabled(): boolean {
  return isDatabaseEnabled();
}

async function context(userId: string, now = Date.now()): Promise<ProgressContext> {
  const themes = (await listThemes()).filter((t) => t.modes.solo && t.questionCount > 0);
  const categories = new Map(themes.map((t) => [t.category.id, { id: t.category.id, name: t.category.name }]));
  return {
    userId,
    now,
    categories: [...categories.values()],
    themes: themes.map((t) => ({ id: t.id, slug: t.slug, name: t.name })),
  };
}

/** First load: start from the statistics the player already has. */
async function initialState(userId: string, now: number): Promise<ProgressState> {
  const s = emptyState(now);
  const stats = await store.existingStats(userId);
  s.life.games = stats.games;
  s.life.answered = stats.answered;
  s.life.correct = stats.correct;
  s.life.perfect = stats.perfect;
  s.life.themes = stats.themes.filter((t) => t.games > 0).map((t) => t.themeId);
  const counts = await Promise.all(stats.themes.map((t) => store.themeMasteryCounts(userId, t.themeId)));
  stats.themes.forEach((t, i) => {
    s.themes[t.themeId] = { games: t.games, correct: t.correct, perfect: t.perfect, distinct: counts[i].distinct, total: counts[i].total };
  });
  return s;
}

async function load(userId: string, now: number) {
  const row = await store.loadProgress(userId);
  if (row) return row;
  return { state: await initialState(userId, now), revision: null as number | null };
}

/** Reads, changes and saves the state with optimistic locking. */
async function mutate<T>(userId: string, now: number, fn: (s: ProgressState) => { state: ProgressState | null; result: T }): Promise<T> {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const row = await load(userId, now);
    const { state, result } = fn(row.state);
    if (!state) return result;
    if (await store.saveProgress(userId, state, row.revision)) return result;
  }
  throw new Error("player_progress: too much contention");
}

function factsFrom(session: SoloSession, categoryId: string, mastery: { distinct: number; total: number }): GameFacts {
  const summary = summarize(session);
  return {
    matchId: session.id,
    themeId: session.themeId,
    categoryId,
    questions: session.questions.map((q, i) => ({
      difficulty: q.question.difficulty,
      correct: q.answer?.correct ?? false,
      timedOut: q.answer?.timedOut ?? true,
      responseTime: summary.questions[i].responseTime,
    })),
    themeDistinct: mastery.distinct,
    themeTotal: mastery.total,
  };
}

/**
 * Updates missions, streak, mastery and achievements after a recorded game,
 * then credits the automatic QP. Idempotent per match.
 */
export async function recordGameProgress(userId: string, session: SoloSession): Promise<ProgressEvent[]> {
  if (session.status !== "finished") return [];
  const existing = await store.loadProgress(userId);
  if (existing?.state.processed.includes(session.id)) return [];
  const now = Date.now();
  const [ctx, mastery, themes] = await Promise.all([
    context(userId, now),
    store.themeMasteryCounts(userId, session.themeId),
    listThemes(),
  ]);
  const categoryId = themes.find((t) => t.id === session.themeId)?.categoryId ?? "";
  const facts = factsFrom(session, categoryId, mastery);
  const out = await mutate(userId, now, (s) => {
    const r = applyGame(s, facts, ctx);
    return { state: r.state === s ? null : r.state, result: r };
  });
  for (const g of out.grants) await store.grantReward(userId, g);
  return out.events;
}

/** What the end-of-game recap shows for this match. */
export async function gameEvents(userId: string, matchId: string): Promise<ProgressEvent[]> {
  const row = await store.loadProgress(userId);
  return row?.state.last?.matchId === matchId ? row.state.last.events : [];
}

export interface ProgressPage {
  view: ProgressView;
  balance: number;
}

export async function getProgressPage(userId: string): Promise<ProgressPage> {
  const now = Date.now();
  const ctx = await context(userId, now);
  const row = await load(userId, now);
  if (row.revision === null) await store.saveProgress(userId, row.state, null);
  const s = current(row.state, now);
  const [claimed, balance] = await Promise.all([
    store.claimedRefs(userId, s.day.date, s.week.key),
    store.walletBalance(userId),
  ]);
  return { view: buildView(s, ctx, claimed), balance };
}

export async function claimReward(userId: string, ref: string): Promise<{ ok: boolean; qp: number }> {
  const now = Date.now();
  const ctx = await context(userId, now);
  const { state } = await load(userId, now);
  const s = current(state, now);
  const claimed = await store.claimedRefs(userId, s.day.date, s.week.key);
  const item = findClaimable(buildView(s, ctx, claimed), ref);
  if (!item) return { ok: false, qp: 0 };
  const ok = await store.grantReward(userId, { ref: item.ref, qp: item.qp, xp: item.xp, cosmetics: item.cosmetics, reason: item.title });
  return { ok, qp: ok ? item.qp : 0 };
}

/** Claims every reward that is ready. */
export async function claimAll(userId: string): Promise<{ count: number; qp: number }> {
  const { view } = await getProgressPage(userId);
  const refs = [
    ...view.daily.items, view.daily.chest, ...view.weekly.items, view.weekly.chest,
    ...view.mastery.flatMap((m) => m.tiers), ...view.achievements.flatMap((a) => a.tiers),
  ].filter((i) => i.status === "claimable");
  let count = 0;
  let qp = 0;
  for (const item of refs) {
    const ok = await store.grantReward(userId, { ref: item.ref, qp: item.qp, xp: item.xp, cosmetics: item.cosmetics, reason: item.title });
    if (ok) {
      count++;
      qp += item.qp;
    }
  }
  return { count, qp };
}

export async function rerollMission(userId: string, slot: number): Promise<boolean> {
  const now = Date.now();
  const ctx = await context(userId, now);
  return mutate(userId, now, (s) => {
    const next = rerollDaily(s, ctx, slot);
    return { state: next, result: next !== null };
  });
}

/* ------------------------------------------------------------------ */
/* Cosmetics                                                            */
/* ------------------------------------------------------------------ */

export interface CosmeticsPage {
  frames: Array<{ id: string; src: string }>;
  titles: Array<{ id: string; label: string }>;
  equippedFrame: string | null;
  equippedTitle: string | null;
}

export async function getCosmetics(userId: string): Promise<CosmeticsPage> {
  const [owned, eq, themes] = await Promise.all([store.ownedCosmetics(userId), store.equipped(userId), listThemes()]);
  const themeName = (id: string) => themes.find((t) => t.id === id)?.name;
  const frames = owned
    .filter((c) => c.startsWith("frame:"))
    .map((c) => ({ id: c.slice(6), src: frameSrc(c.slice(6)) }))
    .filter((f): f is { id: string; src: string } => f.src !== null);
  const titles = owned
    .filter((c) => c.startsWith("title:"))
    .map((c) => ({ id: c.slice(6), label: titleLabel(c.slice(6), themeName) }))
    .filter((t): t is { id: string; label: string } => t.label !== null);
  return {
    frames,
    titles,
    equippedFrame: eq.frame && frames.some((f) => f.id === eq.frame) ? eq.frame : null,
    equippedTitle: eq.title && titles.some((t) => t.id === eq.title) ? eq.title : null,
  };
}

/** Equips an owned frame or title (null removes it). */
export async function equipCosmetic(userId: string, kind: "frame" | "title", id: string | null): Promise<boolean> {
  if (id !== null) {
    const owned = await store.ownedCosmetics(userId);
    if (!owned.includes(`${kind}:${id}`)) return false;
  }
  await store.setEquipped(userId, kind === "frame" ? { equipped_frame: id } : { equipped_title: id });
  return true;
}

/** Equipped frame image and title label, for avatars across the site. */
export async function getEquippedLook(userId: string): Promise<{ frameSrc: string | null; title: string | null }> {
  const [eq, themes] = await Promise.all([store.equipped(userId), listThemes()]);
  return {
    frameSrc: eq.frame ? frameSrc(eq.frame) : null,
    title: eq.title ? titleLabel(eq.title, (id) => themes.find((t) => t.id === id)?.name) : null,
  };
}

export async function getBalance(userId: string): Promise<number> {
  return store.walletBalance(userId);
}
