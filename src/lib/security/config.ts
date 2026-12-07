/**
 * Request limits, per player (or per IP address for guests). Client-safe.
 * `shared: true` counts in the database, so the limit holds across server
 * instances; otherwise it is counted in the memory of each instance (cheap,
 * used on the hot path of a game).
 */
export interface RateRule {
  id: string;
  limit: number;
  windowSeconds: number;
  shared: boolean;
}

export const RATE_LIMITS = {
  /** Starting a game creates a row in `matches`. */
  gameStart: { id: "game-start", limit: 20, windowSeconds: 60, shared: true },
  /** /next, /answer and /summary: a game needs about 2 calls per question. */
  gameAction: { id: "game-action", limit: 240, windowSeconds: 60, shared: false },
  /** Saving, publishing or archiving questions in the back-office. */
  adminWrite: { id: "admin-write", limit: 120, windowSeconds: 60, shared: true },
  /** Question imports (up to `QUESTION_RULES.importMaxRows` each). */
  adminImport: { id: "admin-import", limit: 10, windowSeconds: 600, shared: true },
} as const satisfies Record<string, RateRule>;
