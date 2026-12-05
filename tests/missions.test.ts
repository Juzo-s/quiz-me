import { describe, expect, it } from "vitest";
import {
  addDays, applyGame, buildView, dailyMissions, emptyState, findClaimable, gameQp, localDate, rerollDaily,
  visibleStreak, weekKey, weeklyMissions, type GameFacts, type ProgressContext, type ProgressState,
} from "@/lib/progression/missions";
import { ACHIEVEMENTS, GAME_QP, LEGEND_REQUIRES, STREAK_BONUS_QP } from "@/lib/progression/missions-config";
import { frameSrc, titleLabel } from "@/lib/progression/cosmetics";
import type { Difficulty } from "@/lib/types";

// 2026-12-07 is a Monday. Noon in Paris = 11:00 UTC in winter.
const T0 = Date.parse("2026-12-07T11:00:00Z");
const DAY = 86_400_000;

function ctx(now = T0): ProgressContext {
  return {
    userId: "user-1",
    now,
    categories: [{ id: "cat-sport", name: "Sport" }, { id: "cat-anime", name: "Anime" }],
    themes: [
      { id: "th-football", slug: "football", name: "Football" },
      { id: "th-naruto", slug: "naruto", name: "Naruto" },
      { id: "th-minecraft", slug: "minecraft", name: "Minecraft" },
    ],
  };
}

let n = 0;
function game(correct: number, opts: Partial<GameFacts> & { time?: number; difficulty?: Difficulty } = {}): GameFacts {
  return {
    matchId: `m-${++n}`,
    themeId: "th-football",
    categoryId: "cat-sport",
    themeDistinct: 0,
    themeTotal: 200,
    questions: Array.from({ length: 8 }, (_, i) => ({
      difficulty: opts.difficulty ?? "medium",
      correct: i < correct,
      timedOut: false,
      responseTime: opts.time ?? 4,
    })),
    ...opts,
  };
}

function play(s: ProgressState, facts: GameFacts, c = ctx()) {
  return applyGame(s, facts, c);
}

describe("dates", () => {
  it("uses the Paris calendar day and Monday weeks", () => {
    expect(localDate(Date.parse("2026-12-06T23:30:00Z"))).toBe("2026-12-07"); // 00:30 in Paris
    expect(weekKey("2026-12-13")).toBe("2026-12-07");
    expect(weekKey("2026-12-07")).toBe("2026-12-07");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("mission assignment", () => {
  it("draws one mission per difficulty, stable for a player and a day", () => {
    const s = emptyState(T0);
    const a = dailyMissions("user-1", s.day);
    expect(a.map((m) => m.difficulty)).toEqual(["easy", "medium", "hard"]);
    expect(dailyMissions("user-1", s.day)).toEqual(a);
    expect(weeklyMissions("user-1", s.week)).toHaveLength(5);
    expect(new Set(weeklyMissions("user-1", s.week).map((m) => m.id)).size).toBe(5);
  });

  it("allows one reroll per day, never on a completed mission", () => {
    const s = emptyState(T0);
    const before = dailyMissions("user-1", s.day);
    const r = rerollDaily(s, ctx(), 1)!;
    expect(r).not.toBeNull();
    const after = dailyMissions("user-1", r.day);
    expect(after[1].id).not.toBe(before[1].id);
    expect(after[1].difficulty).toBe("medium");
    expect(after[0]).toEqual(before[0]);
    expect(rerollDaily(r, ctx(), 0)).toBeNull();

    const done = structuredClone(s);
    done.day.done = [before[2].id];
    expect(rerollDaily(done, ctx(), 2)).toBeNull();
  });
});

describe("applyGame", () => {
  it("counts a game once per match id", () => {
    const f = game(6);
    const first = play(emptyState(T0), f);
    expect(first.applied).toBe(true);
    const again = play(first.state, f);
    expect(again.applied).toBe(false);
    expect(again.state).toBe(first.state);
    expect(again.grants).toEqual([]);
  });

  it("ignores games where every question timed out", () => {
    const f = game(0);
    f.questions = f.questions.map((q) => ({ ...q, timedOut: true }));
    const r = play(emptyState(T0), f);
    expect(r.applied).toBe(false);
    expect(r.state.life.games).toBe(0);
    expect(r.state.processed).toContain(f.matchId);
  });

  it("credits game QP with the daily cap", () => {
    expect(gameQp(8, 8)).toBe(GAME_QP.perGame + GAME_QP.goodScoreBonus + GAME_QP.perfectBonus);
    expect(gameQp(5, 8)).toBe(GAME_QP.perGame);
    let s = emptyState(T0);
    let total = 0;
    for (let i = 0; i < 10; i++) {
      const r = play(s, game(8));
      s = r.state;
      total += r.grants.filter((g) => g.ref.startsWith("g:")).reduce((a, g) => a + g.qp, 0);
    }
    expect(total).toBe(GAME_QP.dailyCap);
    expect(s.day.gameQp).toBe(GAME_QP.dailyCap);
  });

  it("tracks the day streak, its bonus and freezes", () => {
    let s = emptyState(T0);
    const streakGrants: number[] = [];
    for (let d = 0; d < 8; d++) {
      const r = play(s, game(4), ctx(T0 + d * DAY));
      s = r.state;
      streakGrants.push(...r.grants.filter((g) => g.ref.startsWith("sb:")).map((g) => g.qp));
      // A second game the same day gives no new streak bonus.
      const again = play(s, game(4), ctx(T0 + d * DAY + 1000));
      s = again.state;
      expect(again.grants.some((g) => g.ref.startsWith("sb:"))).toBe(false);
    }
    expect(s.streak.current).toBe(8);
    expect(streakGrants).toEqual([...STREAK_BONUS_QP, STREAK_BONUS_QP[0]]);
    expect(s.streak.freezes).toBe(1);

    // Miss one day: the freeze saves the streak.
    s = play(s, game(4), ctx(T0 + 9 * DAY)).state;
    expect(s.streak.current).toBe(9);
    expect(s.streak.freezes).toBe(0);

    // Miss two days without freeze: back to 1, best kept.
    expect(visibleStreak(s.streak, localDate(T0 + 12 * DAY)).current).toBe(0);
    s = play(s, game(4), ctx(T0 + 12 * DAY)).state;
    expect(s.streak.current).toBe(1);
    expect(s.streak.best).toBe(9);
  });

  it("feeds daily missions into the weekly count and the lifetime count", () => {
    let s = emptyState(T0);
    for (let i = 0; i < 4; i++) s = play(s, game(8, { themeId: i % 2 ? "th-football" : "th-naruto", categoryId: i % 2 ? "cat-sport" : "cat-anime", difficulty: "expert", time: 1 })).state;
    // Every daily mission in the pool is met by 4 perfect, fast, expert games on 2 themes (incl. first game in a theme).
    expect(s.day.done).toHaveLength(3);
    expect(s.week.dailyDone).toBe(3);
    expect(s.life.dailyDone).toBe(3);

    const view = buildView(s, ctx());
    expect(view.daily.items.every((i) => i.status === "claimable")).toBe(true);
    expect(view.daily.chest.status).toBe("claimable");
  });

  it("resets daily counters on a new day but keeps the week", () => {
    let s = play(emptyState(T0), game(8)).state;
    const view = buildView(s, ctx(T0 + DAY));
    expect(view.date).toBe("2026-12-08");
    expect(view.weekly.items.length).toBe(5);
    s = play(s, game(8), ctx(T0 + DAY)).state;
    expect(s.day.games).toBe(1);
    expect(s.week.games).toBe(2);
    expect(s.week.days).toEqual(["2026-12-07", "2026-12-08"]);
  });

  it("reports rewards newly reached by the game", () => {
    let s = emptyState(T0);
    s.life.games = 9;
    const r = play(s, game(5));
    s = r.state;
    expect(r.events.some((e) => e.kind === "reward" && e.label === "Quiz Addict · palier 10")).toBe(true);
  });
});

describe("theme mastery", () => {
  it("reaches Expert with 400 correct answers and 3 perfect games, with the theme frame", () => {
    const s = emptyState(T0);
    s.themes["th-football"] = { games: 79, correct: 396, perfect: 2, distinct: 150, total: 200 };
    const r = play(s, game(8, { themeDistinct: 152 }));
    const fb = buildView(r.state, ctx()).mastery.find((m) => m.themeId === "th-football")!;
    const expert = fb.tiers.find((t) => t.tier === "expert")!;
    expect(expert.status).toBe("claimable");
    expect(expert.cosmetics).toEqual(["title:mastery:expert:th-football", "frame:theme:football"]);
    expect(fb.tiers.find((t) => t.tier === "maitre")!.status).toBe("progress");
    expect(r.events.some((e) => e.label === "Expert de Football")).toBe(true);
  });

  it("gives no frame to themes that have none yet", () => {
    const s = emptyState(T0);
    s.themes["th-minecraft"] = { games: 100, correct: 500, perfect: 5, distinct: 10, total: 200 };
    const mc = buildView(s, ctx()).mastery.find((m) => m.themeId === "th-minecraft")!;
    expect(mc.tiers.find((t) => t.tier === "expert")!.cosmetics).toEqual(["title:mastery:expert:th-minecraft"]);
  });

  it("requires 90 % of the theme's questions for Maître", () => {
    const s = emptyState(T0);
    s.themes["th-naruto"] = { games: 300, correct: 2000, perfect: 12, distinct: 179, total: 200 };
    const tier = () => buildView(s, ctx()).mastery[0].tiers.find((t) => t.tier === "maitre")!;
    expect(tier().status).toBe("progress");
    s.themes["th-naruto"].distinct = 180;
    expect(tier().status).toBe("claimable");
  });
});

describe("achievements", () => {
  it("unlocks Réflexes d'Or on a fast and accurate 50-answer window", () => {
    let s = emptyState(T0);
    for (let i = 0; i < 6; i++) s = play(s, game(7, { time: 3 })).state;
    expect(s.life.reflexes).toBe(false); // 48 answers
    s = play(s, game(7, { time: 3 })).state;
    expect(s.life.reflexes).toBe(true);
  });

  it("does not count Réflexes d'Or when answering at random", () => {
    let s = emptyState(T0);
    for (let i = 0; i < 8; i++) s = play(s, game(3, { time: 1 })).state;
    expect(s.life.reflexes).toBe(false);
  });

  it("Légende needs the 13 other circles and stays out of reach while some are unavailable", () => {
    expect(LEGEND_REQUIRES).toHaveLength(13);
    const view = buildView(emptyState(T0), ctx());
    const unavailable = view.achievements.filter((a) => a.unavailable).map((a) => a.id);
    expect(unavailable.sort()).toEqual(["competiteur", "esprit-equipe", "grimpeur"]);
    expect(view.achievements.find((a) => a.id === "legende")!.value).toBe(0);
  });

  it("gives each circle its frame and title on the frame tier", () => {
    for (const a of ACHIEVEMENTS) {
      expect(a.tiers.filter((t) => t.frame)).toHaveLength(1);
      expect(frameSrc(a.frame)).toBe(`/frames/${a.frame}.webp`);
    }
  });
});

describe("claims", () => {
  it("only finds rewards that are earned and not yet claimed", () => {
    let s = emptyState(T0);
    s.life.games = 9;
    s = play(s, game(5)).state;
    const view = buildView(s, ctx());
    expect(findClaimable(view, "a:quiz-addict:10")).toBeDefined();
    expect(findClaimable(view, "a:quiz-addict:50")).toBeUndefined();
    expect(findClaimable(view, "a:nope:1")).toBeUndefined();
    const claimed = buildView(s, ctx(), new Set(["a:quiz-addict:10"]));
    expect(findClaimable(claimed, "a:quiz-addict:10")).toBeUndefined();
  });
});

describe("cosmetics", () => {
  it("labels titles", () => {
    const name = (id: string) => (id === "th-football" ? "Football" : undefined);
    expect(titleLabel("mastery:expert:th-football", name)).toBe("Expert de Football");
    expect(titleLabel("ach:fidele")).toBe("Fidèle");
    expect(titleLabel("assidu:2026-12")).toBe("Assidu de décembre 2026");
    expect(titleLabel("nope")).toBeNull();
    expect(frameSrc("theme:football")).toBe("/frames/football.webp");
    expect(frameSrc("theme:minecraft")).toBeNull();
  });
});
