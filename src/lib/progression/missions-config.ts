/**
 * Missions, mastery tiers, achievements and Quiz Points rules (Phase 6).
 * Every number of the reward economy lives here. QP are cosmetic only.
 * Client-safe: no server imports.
 */

/** Days and weeks change at midnight in this time zone. */
export const PROGRESSION_TIME_ZONE = "Europe/Paris";

/** QP earned by simply finishing games, outside missions. */
export const GAME_QP = {
  perGame: 5,
  /** Extra when the score reaches `goodScoreRatio`. */
  goodScoreBonus: 5,
  goodScoreRatio: 6 / 8,
  perfectBonus: 15,
  /** Daily cap on QP earned this way (missions are not capped). */
  dailyCap: 100,
} as const;

/** Day-streak bonus, by position in the 7-day cycle (day 1 → index 0). */
export const STREAK_BONUS_QP = [10, 15, 20, 25, 30, 40, 100] as const;

export const STREAK_FREEZE = {
  /** One freeze earned every N days of streak. */
  earnEveryDays: 7,
  max: 2,
} as const;

export const DAILY_CHEST = { qp: 50, xp: 50 } as const;
export const WEEKLY_CHEST = { qp: 300 } as const;
export const DAILY_REROLLS = 1;

/** Answer counted as "fast" for missions / achievements (seconds). */
export const FAST_ANSWER_SECONDS = { mission: 3, achievement: 2 } as const;

/* ------------------------------------------------------------------ */
/* Counters                                                             */
/* ------------------------------------------------------------------ */

/** Counters kept per day and per week. Missions read one of them. */
export type PeriodMetric =
  | "games"
  | "correct"
  | "themes"
  | "categoryGames"
  | "goodGames"
  | "bestRun"
  | "fastCorrect"
  | "hardCorrect"
  | "newThemeGood"
  | "perfect"
  | "days"
  | "themesGood"
  | "expertCorrect"
  | "dailyDone";

export type MissionDifficulty = "easy" | "medium" | "hard";

export interface MissionDef {
  id: string;
  /** `{category}` is replaced by the category of the day. */
  title: string;
  metric: PeriodMetric;
  target: number;
  qp: number;
  difficulty?: MissionDifficulty;
}

/** Daily pool: each day draws one easy, one medium and one hard mission. */
export const DAILY_MISSIONS: readonly MissionDef[] = [
  { id: "d-games-3", title: "Termine 3 parties", metric: "games", target: 3, qp: 30, difficulty: "easy" },
  { id: "d-themes-2", title: "Joue 2 thèmes différents", metric: "themes", target: 2, qp: 30, difficulty: "easy" },
  { id: "d-category", title: "Joue une partie en {category}", metric: "categoryGames", target: 1, qp: 30, difficulty: "easy" },
  { id: "d-correct-20", title: "Obtiens 20 bonnes réponses", metric: "correct", target: 20, qp: 40, difficulty: "medium" },
  { id: "d-good-1", title: "Fais au moins 6/8 dans une partie", metric: "goodGames", target: 1, qp: 40, difficulty: "medium" },
  { id: "d-run-5", title: "Enchaîne 5 bonnes réponses d'affilée", metric: "bestRun", target: 5, qp: 40, difficulty: "medium" },
  { id: "d-fast-5", title: "Réponds juste en moins de 3 s à 5 questions", metric: "fastCorrect", target: 5, qp: 40, difficulty: "medium" },
  { id: "d-hard-3", title: "Réussis 3 questions difficiles ou expertes", metric: "hardCorrect", target: 3, qp: 50, difficulty: "hard" },
  { id: "d-new-theme", title: "Fais au moins 7/8 dans un thème jamais joué", metric: "newThemeGood", target: 1, qp: 60, difficulty: "hard" },
  { id: "d-perfect", title: "Réussis une partie parfaite (8/8)", metric: "perfect", target: 1, qp: 75, difficulty: "hard" },
];

/** Weekly pool: each week draws `WEEKLY_COUNT` missions from it. */
export const WEEKLY_MISSIONS: readonly MissionDef[] = [
  { id: "w-games-25", title: "Termine 25 parties", metric: "games", target: 25, qp: 150 },
  { id: "w-correct-150", title: "Obtiens 150 bonnes réponses", metric: "correct", target: 150, qp: 150 },
  { id: "w-themes-6", title: "Joue 6 thèmes différents", metric: "themes", target: 6, qp: 120 },
  { id: "w-days-5", title: "Joue au moins une partie sur 5 jours différents", metric: "days", target: 5, qp: 150 },
  { id: "w-themes-good-5", title: "Fais au moins 7/8 dans 5 thèmes différents", metric: "themesGood", target: 5, qp: 200 },
  { id: "w-perfect-3", title: "Réussis 3 parties parfaites", metric: "perfect", target: 3, qp: 200 },
  { id: "w-expert-20", title: "Réussis 20 questions expertes", metric: "expertCorrect", target: 20, qp: 200 },
  { id: "w-daily-10", title: "Termine 10 missions quotidiennes", metric: "dailyDone", target: 10, qp: 150 },
];
export const WEEKLY_COUNT = 5;

/** Score ratio for "6/8" and "7/8" style conditions. */
export const GOOD_GAME_RATIO = 6 / 8;
export const GREAT_GAME_RATIO = 7 / 8;

/* ------------------------------------------------------------------ */
/* Theme mastery                                                        */
/* ------------------------------------------------------------------ */

export type MasteryTierId = "initie" | "connaisseur" | "expert" | "maitre";

export interface MasteryTierDef {
  id: MasteryTierId;
  name: string;
  /** Requirements inside the theme; every one must be met. */
  games?: number;
  correct?: number;
  perfect?: number;
  /** Share of the theme's questions already answered correctly at least once. */
  distinctRatio?: number;
  qp: number;
  /** The theme frame is given with this tier. */
  givesFrame?: boolean;
}

export const MASTERY_TIERS: readonly MasteryTierDef[] = [
  { id: "initie", name: "Initié", games: 10, qp: 50 },
  { id: "connaisseur", name: "Connaisseur", correct: 150, qp: 150 },
  { id: "expert", name: "Expert", correct: 400, perfect: 3, qp: 400, givesFrame: true },
  { id: "maitre", name: "Maître", distinctRatio: 0.9, perfect: 10, qp: 800 },
];

/* ------------------------------------------------------------------ */
/* Permanent achievements (the 15 profile circles)                      */
/* ------------------------------------------------------------------ */

export type AchievementMetric =
  | "games"
  | "answered"
  | "themes"
  | "fastCorrect"
  | "bestStreak"
  | "reflexes"
  | "bestGoodRun"
  | "expertThemes"
  | "masterThemes"
  | "dailyDone"
  | "achievements";

export interface AchievementTier {
  target: number;
  qp: number;
  /** Frame id unlocked with this tier (see `cosmetics.ts`). */
  frame?: string;
  /** Title id unlocked with this tier. */
  title?: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  /** Frame shown for this achievement in the showcase. */
  frame: string;
  metric: AchievementMetric;
  tiers: readonly AchievementTier[];
  /** Not reachable yet: shown greyed out with this label. */
  unavailable?: string;
}

const a = (id: string, name: string, description: string, metric: AchievementMetric, tiers: AchievementTier[], unavailable?: string): AchievementDef => ({
  id, name, description, frame: id, metric, tiers, unavailable,
});
const last = (target: number, qp: number, id: string): AchievementTier => ({ target, qp, frame: id, title: `ach:${id}` });

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  a("curieux", "Curieux", "Joue à 10 thèmes différents", "themes", [{ target: 5, qp: 50 }, last(10, 200, "curieux")]),
  a("quiz-addict", "Quiz Addict", "Termine 100 parties", "games", [{ target: 10, qp: 50 }, { target: 50, qp: 100 }, last(100, 300, "quiz-addict")]),
  a("fidele", "Fidèle", "Joue 30 jours d'affilée", "bestStreak", [{ target: 7, qp: 100, title: "streak:7" }, last(30, 500, "fidele"), { target: 100, qp: 1000, title: "streak:100" }, { target: 365, qp: 3000, title: "streak:365" }]),
  a("explorateur", "Explorateur", "Réponds à 1 000 questions", "answered", [{ target: 100, qp: 50 }, { target: 500, qp: 100 }, last(1000, 300, "explorateur")]),
  a("chronometre", "Chronomètre", "100 bonnes réponses en moins de 2 s", "fastCorrect", [{ target: 25, qp: 100 }, last(100, 400, "chronometre")]),
  a("reflexes-or", "Réflexes d'Or", "Temps moyen sous 5 s sur 50 questions d'affilée, avec 80 % de bonnes réponses", "reflexes", [last(1, 500, "reflexes-or")]),
  a("serie-comptee", "Série Comptée", "25 parties d'affilée à 6/8 ou plus", "bestGoodRun", [{ target: 5, qp: 50 }, { target: 10, qp: 100 }, last(25, 500, "serie-comptee")]),
  a("expert", "Expert", "Atteins le palier Expert sur un thème", "expertThemes", [last(1, 400, "expert")]),
  a("maitre-du-quiz", "Maître du Quiz", "Atteins le palier Maître sur un thème", "masterThemes", [last(1, 800, "maitre-du-quiz")]),
  a("marathonien", "Marathonien", "Termine 500 parties", "games", [{ target: 250, qp: 300 }, last(500, 800, "marathonien")]),
  a("polyvalent", "Polyvalent", "Atteins le palier Expert sur 5 thèmes", "expertThemes", [{ target: 3, qp: 300 }, last(5, 1000, "polyvalent")]),
  a("missions", "Missions", "Termine 100 missions quotidiennes", "dailyDone", [{ target: 10, qp: 50 }, { target: 50, qp: 150 }, last(100, 500, "missions")]),
  a("competiteur", "Compétiteur", "Remporte 100 duels", "games", [last(100, 800, "competiteur")], "Avec le Duel (phase 4)"),
  a("grimpeur", "Grimpeur", "Atteins le Top 100 d'un thème", "games", [last(1, 600, "grimpeur")], "Avec les classements (phase 5)"),
  a("esprit-equipe", "Esprit d'Équipe", "Mode à deux, plus tard", "games", [last(1, 500, "esprit-equipe")], "Plus tard"),
  a("legende", "Légende", "Débloque les 13 autres cercles", "achievements", [last(13, 2000, "legende")]),
];

/** Achievements counted by Légende (every circle except Légende, Esprit d'Équipe and the Missions frame). */
export const LEGEND_REQUIRES: readonly string[] = ACHIEVEMENTS.map((x) => x.id).filter(
  (id) => !["legende", "esprit-equipe", "missions"].includes(id),
);

/** Réflexes d'Or: rolling window. */
export const REFLEXES = { window: 50, maxAverageSeconds: 5, minAccuracy: 0.8 } as const;

/** Match ids remembered to make game processing idempotent. */
export const PROCESSED_MEMORY = 40;
