/**
 * Missions, streaks, theme mastery and achievements: pure logic.
 *
 * The server feeds it facts it measured itself (a finished game) and stores the
 * resulting state. Time and the player id are injected; nothing here reads a
 * clock, the network or the database, so every rule is unit-tested.
 * Client-safe (types are shared with the UI).
 */
import type { Difficulty } from "@/lib/types";
import { themeFrameId, THEME_FRAME_SLUGS } from "./cosmetics";
import {
  ACHIEVEMENTS, DAILY_CHEST, DAILY_MISSIONS, DAILY_REROLLS, FAST_ANSWER_SECONDS, GAME_QP, GOOD_GAME_RATIO,
  GREAT_GAME_RATIO, LEGEND_REQUIRES, MASTERY_TIERS, PROCESSED_MEMORY, PROGRESSION_TIME_ZONE, REFLEXES,
  STREAK_BONUS_QP, STREAK_FREEZE, WEEKLY_CHEST, WEEKLY_COUNT, WEEKLY_MISSIONS,
  type AchievementDef, type AchievementMetric, type MasteryTierDef, type MissionDef, type MissionDifficulty, type PeriodMetric,
} from "./missions-config";

/* ------------------------------------------------------------------ */
/* State                                                                */
/* ------------------------------------------------------------------ */

export interface DayState {
  date: string;
  games: number;
  correct: number;
  themes: string[];
  categoryGames: number;
  goodGames: number;
  bestRun: number;
  fastCorrect: number;
  hardCorrect: number;
  newThemeGood: number;
  perfect: number;
  /** QP already earned today by finishing games (capped). */
  gameQp: number;
  /** Slot → replacement mission id. */
  rerolls: Record<string, string>;
  /** Daily missions already counted as completed today. */
  done: string[];
}

export interface WeekState {
  /** Monday of the week (YYYY-MM-DD). */
  key: string;
  games: number;
  correct: number;
  themes: string[];
  days: string[];
  themesGood: string[];
  perfect: number;
  expertCorrect: number;
  dailyDone: number;
}

export interface LifeState {
  games: number;
  answered: number;
  correct: number;
  perfect: number;
  themes: string[];
  fastCorrect: number;
  goodRun: number;
  bestGoodRun: number;
  /** Last answers as [correct 0|1, response time in s], for Réflexes d'Or. */
  window: Array<[number, number]>;
  reflexes: boolean;
  dailyDone: number;
}

export interface StreakState {
  current: number;
  best: number;
  last: string | null;
  freezes: number;
}

export interface ThemeMastery {
  games: number;
  correct: number;
  perfect: number;
  /** Distinct questions of the theme answered correctly at least once. */
  distinct: number;
  /** Published questions in the theme when last measured. */
  total: number;
}

export interface ProgressEvent {
  kind: "qp" | "streak" | "reward";
  label: string;
  qp: number;
}

export interface ProgressState {
  v: 1;
  processed: string[];
  day: DayState;
  week: WeekState;
  life: LifeState;
  streak: StreakState;
  themes: Record<string, ThemeMastery>;
  last?: { matchId: string; events: ProgressEvent[] };
}

export interface ProgressContext {
  userId: string;
  now: number;
  /** Categories that have playable themes, for the category of the day. */
  categories: Array<{ id: string; name: string }>;
  themes: Array<{ id: string; slug: string; name: string }>;
}

export interface GameFacts {
  matchId: string;
  themeId: string;
  categoryId: string;
  questions: Array<{ difficulty: Difficulty; correct: boolean; timedOut: boolean; responseTime: number }>;
  /** Distinct theme questions ever answered correctly (this game included) and theme size. */
  themeDistinct: number;
  themeTotal: number;
}

/** A credit the server applies at once (no claim button). */
export interface Grant {
  ref: string;
  qp: number;
  xp: number;
  cosmetics: string[];
  reason: string;
}

/* ------------------------------------------------------------------ */
/* Dates                                                                */
/* ------------------------------------------------------------------ */

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: PROGRESSION_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});

/** Calendar day (YYYY-MM-DD) of `now` in the progression time zone. */
export function localDate(now: number): string {
  return dayFormat.format(new Date(now));
}

const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const fromUtc = (t: number) => new Date(t).toISOString().slice(0, 10);

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * 86_400_000);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

/** Monday of the week containing `date`. */
export function weekKey(date: string): string {
  const dow = (new Date(toUtc(date)).getUTCDay() + 6) % 7; // Monday = 0
  return addDays(date, -dow);
}

/* ------------------------------------------------------------------ */
/* Seeded choice                                                        */
/* ------------------------------------------------------------------ */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function seeded(seed: string) {
  let t = hash(seed);
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const DAILY_SLOTS: readonly MissionDifficulty[] = ["easy", "medium", "hard"];
const missionById = new Map([...DAILY_MISSIONS, ...WEEKLY_MISSIONS].map((m) => [m.id, m]));

/** Today's three missions (one per difficulty), after rerolls. */
export function dailyMissions(userId: string, day: DayState): MissionDef[] {
  const rng = seeded(`${userId}|${day.date}|daily`);
  return DAILY_SLOTS.map((d, slot) => {
    const drawn = pick(DAILY_MISSIONS.filter((m) => m.difficulty === d), rng);
    const override = day.rerolls[String(slot)];
    return (override && missionById.get(override)) || drawn;
  });
}

export function weeklyMissions(userId: string, week: WeekState): MissionDef[] {
  return shuffled(WEEKLY_MISSIONS, seeded(`${userId}|${week.key}|weekly`)).slice(0, WEEKLY_COUNT);
}

export function categoryOfDay(date: string, categories: ProgressContext["categories"]) {
  if (categories.length === 0) return undefined;
  const sorted = [...categories].sort((x, y) => x.id.localeCompare(y.id));
  return sorted[hash(`${date}|category`) % sorted.length];
}

/* ------------------------------------------------------------------ */
/* Initial state and period roll-over                                   */
/* ------------------------------------------------------------------ */

export function emptyDay(date: string): DayState {
  return {
    date, games: 0, correct: 0, themes: [], categoryGames: 0, goodGames: 0, bestRun: 0, fastCorrect: 0,
    hardCorrect: 0, newThemeGood: 0, perfect: 0, gameQp: 0, rerolls: {}, done: [],
  };
}

export function emptyWeek(key: string): WeekState {
  return { key, games: 0, correct: 0, themes: [], days: [], themesGood: [], perfect: 0, expertCorrect: 0, dailyDone: 0 };
}

export function emptyState(now: number): ProgressState {
  const date = localDate(now);
  return {
    v: 1,
    processed: [],
    day: emptyDay(date),
    week: emptyWeek(weekKey(date)),
    life: {
      games: 0, answered: 0, correct: 0, perfect: 0, themes: [], fastCorrect: 0, goodRun: 0, bestGoodRun: 0,
      window: [], reflexes: false, dailyDone: 0,
    },
    streak: { current: 0, best: 0, last: null, freezes: 0 },
    themes: {},
  };
}

/** Copy of the state with today's day and this week's counters (fresh ones if the period changed). */
export function current(state: ProgressState, now: number): ProgressState {
  const s: ProgressState = structuredClone(state);
  const date = localDate(now);
  if (s.day.date !== date) s.day = emptyDay(date);
  if (s.week.key !== weekKey(date)) s.week = emptyWeek(weekKey(date));
  return s;
}

/** Streak as it stands today: a broken streak shows 0 even before the next game. */
export function visibleStreak(streak: StreakState, today: string): StreakState {
  if (!streak.last) return streak;
  const missed = daysBetween(streak.last, today) - 1;
  if (missed <= 0 || missed <= streak.freezes) return streak;
  return { ...streak, current: 0 };
}

/* ------------------------------------------------------------------ */
/* Applying a finished game                                             */
/* ------------------------------------------------------------------ */

const bump = (list: string[], v: string) => (list.includes(v) ? list : [...list, v]);

function longestRun(qs: GameFacts["questions"]): number {
  let best = 0;
  let run = 0;
  for (const q of qs) {
    run = q.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function gameQp(correct: number, total: number): number {
  const ratio = total ? correct / total : 0;
  return GAME_QP.perGame + (ratio >= GAME_QP.goodScoreRatio ? GAME_QP.goodScoreBonus : 0) + (total && correct === total ? GAME_QP.perfectBonus : 0);
}

/**
 * Applies a finished game to the progression. Idempotent per match id.
 * Returns the new state, the credits to apply now (game QP, streak bonus) and
 * what to show in the end-of-game recap.
 */
export function applyGame(
  state: ProgressState,
  facts: GameFacts,
  ctx: ProgressContext,
): { state: ProgressState; grants: Grant[]; events: ProgressEvent[]; applied: boolean } {
  if (state.processed.includes(facts.matchId)) return { state, grants: [], events: [], applied: false };
  const before = current(state, ctx.now);
  const s = structuredClone(before);
  s.processed = [...s.processed, facts.matchId].slice(-PROCESSED_MEMORY);

  const qs = facts.questions;
  // Only games where the player actually answered count.
  if (qs.length === 0 || qs.every((q) => q.timedOut)) {
    return { state: s, grants: [], events: [], applied: false };
  }

  const today = s.day.date;
  const total = qs.length;
  const correct = qs.filter((q) => q.correct).length;
  const ratio = correct / total;
  const perfect = correct === total;
  const good = ratio >= GOOD_GAME_RATIO;
  const great = ratio >= GREAT_GAME_RATIO;
  const firstInTheme = !(s.themes[facts.themeId]?.games > 0);
  const category = categoryOfDay(today, ctx.categories);
  const grants: Grant[] = [];
  const events: ProgressEvent[] = [];

  // Day
  const d = s.day;
  d.games++;
  d.correct += correct;
  d.themes = bump(d.themes, facts.themeId);
  if (category && category.id === facts.categoryId) d.categoryGames++;
  if (good) d.goodGames++;
  d.bestRun = Math.max(d.bestRun, longestRun(qs));
  d.fastCorrect += qs.filter((q) => q.correct && q.responseTime < FAST_ANSWER_SECONDS.mission).length;
  d.hardCorrect += qs.filter((q) => q.correct && (q.difficulty === "hard" || q.difficulty === "expert")).length;
  if (firstInTheme && great) d.newThemeGood++;
  if (perfect) d.perfect++;

  // Week
  const w = s.week;
  w.games++;
  w.correct += correct;
  w.themes = bump(w.themes, facts.themeId);
  w.days = bump(w.days, today);
  if (great) w.themesGood = bump(w.themesGood, facts.themeId);
  if (perfect) w.perfect++;
  w.expertCorrect += qs.filter((q) => q.correct && q.difficulty === "expert").length;

  // Lifetime
  const l = s.life;
  l.games++;
  l.answered += total;
  l.correct += correct;
  if (perfect) l.perfect++;
  l.themes = bump(l.themes, facts.themeId);
  l.fastCorrect += qs.filter((q) => q.correct && q.responseTime < FAST_ANSWER_SECONDS.achievement).length;
  l.goodRun = good ? l.goodRun + 1 : 0;
  l.bestGoodRun = Math.max(l.bestGoodRun, l.goodRun);
  l.window = [...l.window, ...qs.map((q): [number, number] => [q.correct ? 1 : 0, Math.round(q.responseTime * 100) / 100])].slice(-REFLEXES.window);
  if (l.window.length >= REFLEXES.window) {
    const avg = l.window.reduce((acc, [, t]) => acc + t, 0) / l.window.length;
    const acc = l.window.reduce((n, [c]) => n + c, 0) / l.window.length;
    if (avg < REFLEXES.maxAverageSeconds && acc >= REFLEXES.minAccuracy) l.reflexes = true;
  }

  // Theme mastery
  const m = s.themes[facts.themeId] ?? { games: 0, correct: 0, perfect: 0, distinct: 0, total: 0 };
  s.themes[facts.themeId] = {
    games: m.games + 1,
    correct: m.correct + correct,
    perfect: m.perfect + (perfect ? 1 : 0),
    distinct: Math.max(m.distinct, facts.themeDistinct),
    total: facts.themeTotal || m.total,
  };

  // Streak (first game of the day)
  const st = s.streak;
  if (st.last !== today) {
    const missed = st.last ? daysBetween(st.last, today) - 1 : 0;
    if (!st.last) st.current = 1;
    else if (missed <= 0) st.current++;
    else if (missed <= st.freezes) {
      st.freezes -= missed;
      st.current++;
    } else st.current = 1;
    st.last = today;
    st.best = Math.max(st.best, st.current);
    if (st.current % STREAK_FREEZE.earnEveryDays === 0) st.freezes = Math.min(STREAK_FREEZE.max, st.freezes + 1);
    const bonus = STREAK_BONUS_QP[(st.current - 1) % STREAK_BONUS_QP.length];
    grants.push({ ref: `sb:${today}`, qp: bonus, xp: 0, cosmetics: [], reason: `Série de ${st.current} jour${st.current > 1 ? "s" : ""}` });
    events.push({ kind: "streak", label: `Série : ${st.current} jour${st.current > 1 ? "s" : ""}`, qp: bonus });
  }

  // QP for the game itself (daily cap)
  const qp = Math.min(gameQp(correct, total), Math.max(0, GAME_QP.dailyCap - d.gameQp));
  if (qp > 0) {
    d.gameQp += qp;
    grants.push({ ref: `g:${facts.matchId}`, qp, xp: 0, cosmetics: [], reason: "Partie terminée" });
    events.push({ kind: "qp", label: "Partie terminée", qp });
  }

  // Daily missions completed by this game feed the weekly and lifetime counters.
  for (const mission of dailyMissions(ctx.userId, d)) {
    if (!d.done.includes(mission.id) && metricValue(s, mission.metric) >= mission.target) {
      d.done = [...d.done, mission.id];
      w.dailyDone++;
      l.dailyDone++;
    }
  }

  // Rewards newly reached (to claim on the Missions page).
  const reachedBefore = new Set(reachedRewards(before, ctx).map((r) => r.ref));
  for (const r of reachedRewards(s, ctx)) {
    if (!reachedBefore.has(r.ref)) events.push({ kind: "reward", label: r.title, qp: r.qp });
  }

  s.last = { matchId: facts.matchId, events };
  return { state: s, grants, events, applied: true };
}

/** Replaces one of today's missions that is not completed yet. */
export function rerollDaily(state: ProgressState, ctx: ProgressContext, slot: number): ProgressState | null {
  const s = current(state, ctx.now);
  if (Object.keys(s.day.rerolls).length >= DAILY_REROLLS) return null;
  const missions = dailyMissions(ctx.userId, s.day);
  const mission = missions[slot];
  if (!mission || s.day.done.includes(mission.id)) return null;
  const pool = DAILY_MISSIONS.filter((m) => m.difficulty === mission.difficulty && !missions.some((x) => x.id === m.id));
  if (pool.length === 0) return null;
  const replacement = pick(pool, seeded(`${ctx.userId}|${s.day.date}|reroll|${slot}`));
  s.day.rerolls = { ...s.day.rerolls, [String(slot)]: replacement.id };
  return s;
}

/* ------------------------------------------------------------------ */
/* Reading progress                                                     */
/* ------------------------------------------------------------------ */

function metricValue(s: ProgressState, metric: PeriodMetric): number {
  switch (metric) {
    case "themes": return s.day.themes.length;
    case "days": return s.week.days.length;
    case "themesGood": return s.week.themesGood.length;
    case "expertCorrect": return s.week.expertCorrect;
    case "dailyDone": return s.week.dailyDone;
    default: return s.day[metric];
  }
}

function weeklyValue(s: ProgressState, metric: PeriodMetric): number {
  const w = s.week;
  switch (metric) {
    case "themes": return w.themes.length;
    case "days": return w.days.length;
    case "themesGood": return w.themesGood.length;
    case "games": return w.games;
    case "correct": return w.correct;
    case "perfect": return w.perfect;
    case "expertCorrect": return w.expertCorrect;
    case "dailyDone": return w.dailyDone;
    default: return 0;
  }
}

export function tierReached(tier: MasteryTierDef, m: ThemeMastery | undefined): boolean {
  if (!m) return false;
  if (tier.games !== undefined && m.games < tier.games) return false;
  if (tier.correct !== undefined && m.correct < tier.correct) return false;
  if (tier.perfect !== undefined && m.perfect < tier.perfect) return false;
  if (tier.distinctRatio !== undefined && (m.total === 0 || m.distinct < Math.ceil(m.total * tier.distinctRatio))) return false;
  return true;
}

export function masteryRequirements(tier: MasteryTierDef, m: ThemeMastery | undefined) {
  const out: Array<{ label: string; value: number; target: number }> = [];
  if (tier.games !== undefined) out.push({ label: "parties", value: m?.games ?? 0, target: tier.games });
  if (tier.correct !== undefined) out.push({ label: "bonnes réponses", value: m?.correct ?? 0, target: tier.correct });
  if (tier.distinctRatio !== undefined) {
    out.push({ label: "questions différentes réussies", value: m?.distinct ?? 0, target: Math.max(1, Math.ceil((m?.total ?? 0) * tier.distinctRatio)) });
  }
  if (tier.perfect !== undefined) out.push({ label: "parties parfaites", value: m?.perfect ?? 0, target: tier.perfect });
  return out;
}

const countTier = (s: ProgressState, id: string) =>
  Object.values(s.themes).filter((m) => tierReached(MASTERY_TIERS.find((t) => t.id === id)!, m)).length;

function achievementValue(s: ProgressState, metric: AchievementMetric, depth = 0): number {
  switch (metric) {
    case "games": return s.life.games;
    case "answered": return s.life.answered;
    case "themes": return s.life.themes.length;
    case "fastCorrect": return s.life.fastCorrect;
    case "bestStreak": return s.streak.best;
    case "reflexes": return s.life.reflexes ? 1 : 0;
    case "bestGoodRun": return s.life.bestGoodRun;
    case "expertThemes": return countTier(s, "expert");
    case "masterThemes": return countTier(s, "maitre");
    case "dailyDone": return s.life.dailyDone;
    case "achievements":
      if (depth > 0) return 0;
      return LEGEND_REQUIRES.filter((id) => {
        const def = ACHIEVEMENTS.find((x) => x.id === id)!;
        const frameTier = def.tiers.find((t) => t.frame) ?? def.tiers[def.tiers.length - 1];
        return !def.unavailable && achievementValue(s, def.metric, depth + 1) >= frameTier.target;
      }).length;
  }
}

/* ------------------------------------------------------------------ */
/* View model                                                           */
/* ------------------------------------------------------------------ */

export type RewardStatus = "progress" | "claimable" | "claimed" | "unavailable";

export interface RewardItem {
  ref: string;
  title: string;
  value: number;
  target: number;
  qp: number;
  xp: number;
  /** `frame:<id>` / `title:<id>` given with the reward. */
  cosmetics: string[];
  status: RewardStatus;
}

export interface DailyItem extends RewardItem {
  slot: number;
  difficulty: MissionDifficulty;
  canReroll: boolean;
}

export interface MasteryView {
  themeId: string;
  slug: string;
  name: string;
  games: number;
  distinct: number;
  total: number;
  tiers: Array<RewardItem & { tier: MasteryTierDef["id"]; requirements: ReturnType<typeof masteryRequirements> }>;
}

export interface AchievementView {
  id: string;
  name: string;
  description: string;
  frame: string;
  value: number;
  unavailable?: string;
  /** Final tier reached (the frame is earned). */
  completed: boolean;
  tiers: RewardItem[];
}

export interface ProgressView {
  date: string;
  weekKey: string;
  streak: StreakState;
  categoryOfDay?: { id: string; name: string };
  daily: { items: DailyItem[]; chest: RewardItem; rerollsLeft: number };
  weekly: { items: RewardItem[]; chest: RewardItem };
  mastery: MasteryView[];
  achievements: AchievementView[];
  claimable: number;
}

function status(reached: boolean, ref: string, claimed: ReadonlySet<string>): RewardStatus {
  if (claimed.has(ref)) return "claimed";
  return reached ? "claimable" : "progress";
}

const missionTitle = (m: MissionDef, category?: { name: string }) =>
  m.title.replace("{category}", category?.name ?? "catégorie du jour");

export function buildView(state: ProgressState, ctx: ProgressContext, claimed: ReadonlySet<string> = new Set()): ProgressView {
  const s = current(state, ctx.now);
  const date = s.day.date;
  const category = categoryOfDay(date, ctx.categories);
  const rerollsLeft = Math.max(0, DAILY_REROLLS - Object.keys(s.day.rerolls).length);

  const dailyItems: DailyItem[] = dailyMissions(ctx.userId, s.day).map((m, slot) => {
    const value = metricValue(s, m.metric);
    const ref = `d:${date}:${m.id}`;
    const st = status(value >= m.target, ref, claimed);
    return {
      ref, slot, difficulty: m.difficulty!, title: missionTitle(m, category), value: Math.min(value, m.target), target: m.target,
      qp: m.qp, xp: 0, cosmetics: [], status: st, canReroll: rerollsLeft > 0 && st === "progress",
    };
  });
  const dailyDone = dailyItems.filter((i) => i.status !== "progress").length;
  const dailyChest: RewardItem = {
    ref: `dc:${date}`, title: "Coffre du jour", value: dailyDone, target: dailyItems.length, qp: DAILY_CHEST.qp,
    xp: DAILY_CHEST.xp, cosmetics: [], status: status(dailyDone === dailyItems.length, `dc:${date}`, claimed),
  };

  const wk = s.week.key;
  const weeklyItems: RewardItem[] = weeklyMissions(ctx.userId, s.week).map((m) => {
    const value = weeklyValue(s, m.metric);
    const ref = `w:${wk}:${m.id}`;
    return { ref, title: m.title, value: Math.min(value, m.target), target: m.target, qp: m.qp, xp: 0, cosmetics: [], status: status(value >= m.target, ref, claimed) };
  });
  const weeklyDone = weeklyItems.filter((i) => i.status !== "progress").length;
  const weeklyChest: RewardItem = {
    ref: `wc:${wk}`, title: "Coffre de la semaine", value: weeklyDone, target: weeklyItems.length, qp: WEEKLY_CHEST.qp,
    xp: 0, cosmetics: [`title:assidu:${addDays(wk, 3).slice(0, 7)}`] /* month holding the week's Thursday */, status: status(weeklyDone === weeklyItems.length, `wc:${wk}`, claimed),
  };

  const mastery: MasteryView[] = ctx.themes
    .filter((t) => s.themes[t.id]?.games)
    .map((t) => {
      const m = s.themes[t.id];
      return {
        themeId: t.id, slug: t.slug, name: t.name, games: m.games, distinct: m.distinct, total: m.total,
        tiers: MASTERY_TIERS.map((tier) => {
          const ref = `m:${t.id}:${tier.id}`;
          const reqs = masteryRequirements(tier, m);
          const cosmetics = [`title:mastery:${tier.id}:${t.id}`];
          if (tier.givesFrame && THEME_FRAME_SLUGS.includes(t.slug)) cosmetics.push(`frame:${themeFrameId(t.slug)}`);
          const main = reqs[0];
          return {
            ref, tier: tier.id, title: `${tier.name} de ${t.name}`, value: Math.min(main.value, main.target), target: main.target,
            qp: tier.qp, xp: 0, cosmetics, requirements: reqs, status: status(tierReached(tier, m), ref, claimed),
          };
        }),
      };
    })
    .sort((x, y) => y.games - x.games);

  const achievements: AchievementView[] = ACHIEVEMENTS.map((def: AchievementDef) => {
    const value = def.unavailable ? 0 : achievementValue(s, def.metric);
    const tiers = def.tiers.map((tier): RewardItem => {
      const ref = `a:${def.id}:${tier.target}`;
      const cosmetics = [...(tier.frame ? [`frame:${tier.frame}`] : []), ...(tier.title ? [`title:${tier.title}`] : [])];
      return {
        ref, title: tier.frame ? `${def.name}` : `${def.name} · palier ${tier.target}`, value: Math.min(value, tier.target), target: tier.target,
        qp: tier.qp, xp: 0, cosmetics, status: def.unavailable ? "unavailable" : status(value >= tier.target, ref, claimed),
      };
    });
    const frameTier = def.tiers.find((t) => t.frame) ?? def.tiers[def.tiers.length - 1];
    return {
      id: def.id, name: def.name, description: def.description, frame: def.frame, value, unavailable: def.unavailable,
      completed: !def.unavailable && value >= frameTier.target, tiers,
    };
  });

  const all = [...dailyItems, dailyChest, ...weeklyItems, weeklyChest, ...mastery.flatMap((m) => m.tiers), ...achievements.flatMap((x) => x.tiers)];
  return {
    date,
    weekKey: wk,
    streak: visibleStreak(s.streak, date),
    categoryOfDay: category,
    daily: { items: dailyItems, chest: dailyChest, rerollsLeft },
    weekly: { items: weeklyItems, chest: weeklyChest },
    mastery,
    achievements,
    claimable: all.filter((i) => i.status === "claimable").length,
  };
}

/** Every reward whose condition is met (claimed or not). */
export function reachedRewards(state: ProgressState, ctx: ProgressContext): RewardItem[] {
  const v = buildView(state, ctx);
  return [
    ...v.daily.items, v.daily.chest, ...v.weekly.items, v.weekly.chest,
    ...v.mastery.flatMap((m) => m.tiers), ...v.achievements.flatMap((x) => x.tiers),
  ].filter((i) => i.status === "claimable");
}

/** The reward behind `ref` if it can be claimed now. */
export function findClaimable(view: ProgressView, ref: string): RewardItem | undefined {
  const all = [
    ...view.daily.items, view.daily.chest, ...view.weekly.items, view.weekly.chest,
    ...view.mastery.flatMap((m) => m.tiers), ...view.achievements.flatMap((x) => x.tiers),
  ];
  return all.find((i) => i.ref === ref && i.status === "claimable");
}
