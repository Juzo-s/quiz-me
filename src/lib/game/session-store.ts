import "server-only";
import { GAME_CONFIG } from "./config";
import { GameError, type SoloSession } from "./engine";

/**
 * Where live games are kept between API calls.
 *
 *  - `memorySessionStore`: process memory, used in demo mode (no database).
 *  - `databaseSessionStore` (./session-store.db.ts): the `matches` table, so a
 *    game survives restarts and works across server instances.
 */
export interface StoredGame {
  session: SoloSession;
  /** Account that owns the game; null for a guest. */
  ownerId: string | null;
}

export interface SessionStore {
  create(game: StoredGame): Promise<void>;
  get(id: string): Promise<StoredGame | undefined>;
  /**
   * Loads the game, applies `fn` (which may mutate the session or throw) and
   * saves it atomically. Concurrent updates are retried, never merged blindly.
   */
  update<T>(id: string, fn: (game: StoredGame) => T): Promise<T>;
}

const globalForStore = globalThis as unknown as { __quizMeSessions?: Map<string, StoredGame> };
const games = (globalForStore.__quizMeSessions ??= new Map());

const expired = (g: StoredGame, now: number) => now - g.session.createdAt > GAME_CONFIG.sessionTtlMs;

export const memorySessionStore: SessionStore = {
  async create(game) {
    const now = Date.now();
    for (const [id, g] of games) if (expired(g, now)) games.delete(id);
    games.set(game.session.id, game);
  },
  async get(id) {
    const g = games.get(id);
    if (g && expired(g, Date.now())) {
      games.delete(id);
      return undefined;
    }
    return g;
  },
  async update(id, fn) {
    const g = await this.get(id);
    if (!g) throw new GameError("not_found");
    return fn(g);
  },
};
