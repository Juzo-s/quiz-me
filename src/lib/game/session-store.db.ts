import "server-only";
import { getAdminClient } from "@/lib/supabase/server";
import { GAME_CONFIG } from "./config";
import { GameError, type SoloSession } from "./engine";
import type { SessionStore, StoredGame } from "./session-store";

/**
 * Games stored in `matches`. The engine state (with the correct answers) sits in
 * `matches.state`, which only the server's secret key can read. Writes use
 * optimistic locking on `revision`: two concurrent answers can't both win.
 */

interface MatchRow {
  owner_id: string | null;
  state: SoloSession;
  revision: number;
}

const MAX_ATTEMPTS = 4;

const finishedAt = (s: SoloSession) => (s.status === "finished" ? new Date().toISOString() : null);

export const databaseSessionStore: SessionStore = {
  async create({ session, ownerId }) {
    const { error } = await getAdminClient().from("matches").insert({
      id: session.id,
      mode: session.mode,
      theme_id: session.themeId,
      owner_id: ownerId,
      status: session.status,
      state: session,
      expires_at: new Date(session.createdAt + GAME_CONFIG.sessionTtlMs).toISOString(),
    });
    if (error) throw new Error(`matches.insert: ${error.message}`);
  },

  async get(id) {
    const row = await load(id);
    return row && { session: row.state, ownerId: row.owner_id };
  },

  async update(id, fn) {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const row = await load(id);
      if (!row) throw new GameError("not_found");
      const game: StoredGame = { session: row.state, ownerId: row.owner_id };
      const result = fn(game);
      const { data, error } = await getAdminClient()
        .from("matches")
        .update({
          state: game.session,
          status: game.session.status,
          revision: row.revision + 1,
          updated_at: new Date().toISOString(),
          finished_at: finishedAt(game.session),
        })
        .eq("id", id)
        .eq("revision", row.revision)
        .select("id");
      if (error) throw new Error(`matches.update: ${error.message}`);
      if (data.length === 1) return result;
      // Someone else saved first: reload and replay (the engine is idempotent per answer).
    }
    throw new Error("matches.update: too much contention");
  },
};

async function load(id: string): Promise<MatchRow | undefined> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return undefined;
  const { data, error } = await getAdminClient()
    .from("matches")
    .select("owner_id, state, revision, expires_at, status")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`matches.select: ${error.message}`);
  if (!data) return undefined;
  if (data.status !== "finished" && new Date(data.expires_at).getTime() < Date.now()) return undefined;
  return data as MatchRow;
}
