import "server-only";
import { GAME_CONFIG } from "./config";
import type { SoloSession } from "./engine";

/**
 * Phase 1 session store: process memory.
 *
 * Good enough for local development and a single server instance. Phase 2/4
 * replace it with PostgreSQL (`matches`, `match_answers`) for history and
 * Redis for live sessions, behind this same interface.
 */
export interface SessionStore {
  get(id: string): SoloSession | undefined;
  set(session: SoloSession): void;
}

const globalForStore = globalThis as unknown as { __quizMeSessions?: Map<string, SoloSession> };
const sessions = (globalForStore.__quizMeSessions ??= new Map());

function purge(now: number) {
  for (const [id, s] of sessions) {
    if (now - s.createdAt > GAME_CONFIG.sessionTtlMs) sessions.delete(id);
  }
}

export const memorySessionStore: SessionStore = {
  get(id) {
    const s = sessions.get(id);
    if (s && Date.now() - s.createdAt > GAME_CONFIG.sessionTtlMs) {
      sessions.delete(id);
      return undefined;
    }
    return s;
  },
  set(session) {
    purge(Date.now());
    sessions.set(session.id, session);
  },
};
