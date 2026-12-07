import type { Difficulty } from "@/lib/types";

/**
 * Central gameplay configuration. Every gameplay number lives here so it can
 * later be moved to the `game_settings` table and edited from the admin panel.
 */
export const GAME_CONFIG = {
  solo: {
    questionCount: 8,
    /** Seconds the player has to answer a question. */
    timeLimitSeconds: 10,
    /** Seconds of "3, 2, 1" before the first question. */
    countdownSeconds: 3,
    /**
     * The question is shown alone for this long before the answers appear and
     * the timer starts. The server opens the answer window only after it.
     */
    readingDelayMs: 1500,
    /** Target difficulty mix for a classic game (sums to questionCount). */
    difficultyDistribution: {
      easy: 2,
      medium: 3,
      hard: 2,
      expert: 1,
    } satisfies Record<Difficulty, number>,
  },
  /**
   * Survival: questions keep coming, harder and harder, until the player has
   * lost every life or the theme has no unseen question left.
   */
  survival: {
    lives: 3,
    timeLimitSeconds: 10,
    countdownSeconds: 3,
    readingDelayMs: 1500,
    /**
     * Difficulty curve: this many questions of each difficulty, in order. After
     * the last stage the run continues with the remaining hard and expert
     * questions, then the remaining easy and medium ones.
     */
    stages: [
      { difficulty: "easy", count: 4 },
      { difficulty: "medium", count: 6 },
      { difficulty: "hard", count: 8 },
      { difficulty: "expert", count: 12 },
    ] satisfies ReadonlyArray<{ difficulty: Difficulty; count: number }>,
    /** Longest possible run (also caps the stored queue). */
    maxQuestions: 400,
  },
  scoring: {
    basePoints: 500,
    maxSpeedBonus: 500,
  },
  /**
   * Extra time (ms) the server accepts after the limit to absorb network
   * latency. Answers inside the grace window are scored as if given at the limit
   * boundary, i.e. they still need responseTime < timeLimit after correction.
   */
  latencyGraceMs: 750,
  /**
   * Clock skew tolerated on early answers (client timer started a bit before
   * the server window opened). Earlier answers are rejected, not scored.
   */
  earlyToleranceMs: 250,
  /** In-memory sessions are discarded after this delay. */
  sessionTtlMs: 30 * 60 * 1000,
} as const;

export type SoloConfig = typeof GAME_CONFIG.solo;
export type SurvivalConfig = typeof GAME_CONFIG.survival;
