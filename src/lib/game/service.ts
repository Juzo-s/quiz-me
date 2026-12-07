import "server-only";
import { getQuestionBank, getQuestionsByIds, getThemeBySlug } from "@/lib/data";
import { isDatabaseEnabled } from "@/lib/supabase/config";
import { GAME_CONFIG } from "./config";
import {
  createSoloSession,
  createSurvivalSession,
  GameError,
  serveNext,
  submitAnswer,
  summarize,
  upcomingQuestionIds,
  type SoloSession,
} from "./engine";
import { buildSoloResultPayload } from "./result-payload";
import { buildSurvivalQueue, selectQuestions } from "./select-questions";
import type { ProgressEvent } from "@/lib/progression/missions";
import { memorySessionStore, type SessionStore, type StoredGame } from "./session-store";

/** Persistence hooks for signed-in players (database mode only). */
export interface PlayerData {
  recentQuestionIds(userId: string, themeId: string, limit: number): Promise<string[]>;
  recordSoloResult(matchId: string, payload: ReturnType<typeof buildSoloResultPayload>): Promise<boolean>;
  /** Missions, streak, mastery and achievements (Phase 6). Idempotent per match. */
  recordProgress?(userId: string, session: SoloSession): Promise<unknown>;
  /** Rewards earned by this match, for the end-of-game recap. */
  gameEvents?(userId: string, matchId: string): Promise<ProgressEvent[]>;
}

/**
 * Application service used by the API route handlers.
 * `userId` is the verified account id (or null for a guest), resolved by the caller.
 */
export function createGameService(deps: {
  store: SessionStore;
  playerData?: PlayerData;
  clock?: () => number;
}) {
  const { store, playerData } = deps;
  const clock = deps.clock ?? (() => Date.now());

  /** A game started by an account can only be played by that account. */
  const authorize = (game: StoredGame, userId: string | null) => {
    if (game.ownerId && game.ownerId !== userId) throw new GameError("not_found");
  };

  const record = async (game: StoredGame) => {
    if (!playerData || !game.ownerId || game.session.status !== "finished") return;
    await playerData.recordSoloResult(game.session.id, buildSoloResultPayload(game.session));
    if (playerData.recordProgress) {
      // Missions must never break a game: the result is already saved.
      try {
        await playerData.recordProgress(game.ownerId, game.session);
      } catch (err) {
        console.error("recordProgress", err);
      }
    }
  };

  return {
    async startSolo(themeSlug: string, userId: string | null, clientRecentlySeen: string[] = []) {
      const theme = await getThemeBySlug(themeSlug);
      if (!theme || !theme.modes.solo) throw new GameError("not_found", "Thème introuvable");
      // Signed-in players: the server's own history decides. Guests: the browser's hint.
      const recentlySeen =
        userId && playerData ? await playerData.recentQuestionIds(userId, theme.id, GAME_CONFIG.solo.questionCount * 2) : clientRecentlySeen.slice(0, 500);
      const cfg = GAME_CONFIG.solo;
      const questions = selectQuestions(await getQuestionBank(theme.id), {
        count: cfg.questionCount,
        distribution: cfg.difficultyDistribution,
        recentlySeen: new Set(recentlySeen),
      });
      if (questions.length === 0) throw new GameError("not_found", "Aucune question disponible");
      const session = createSoloSession({
        id: crypto.randomUUID(),
        themeId: theme.id,
        questions,
        now: clock(),
        timeLimitSeconds: cfg.timeLimitSeconds,
        readingDelayMs: cfg.readingDelayMs,
      });
      await store.create({ session, ownerId: userId });
      return {
        gameId: session.id,
        themeId: theme.id,
        mode: "solo" as const,
        questionCount: session.questions.length,
        timeLimitSeconds: session.timeLimitSeconds,
        countdownSeconds: cfg.countdownSeconds,
      };
    },

    async startSurvival(themeSlug: string, userId: string | null, clientRecentlySeen: string[] = []) {
      const theme = await getThemeBySlug(themeSlug);
      if (!theme || !theme.modes.survival) throw new GameError("not_found", "Thème introuvable");
      const cfg = GAME_CONFIG.survival;
      const recentlySeen =
        userId && playerData ? await playerData.recentQuestionIds(userId, theme.id, 64) : clientRecentlySeen.slice(0, 500);
      const queue = buildSurvivalQueue(await getQuestionBank(theme.id), {
        stages: cfg.stages,
        recentlySeen: new Set(recentlySeen),
        maxQuestions: cfg.maxQuestions,
      });
      if (queue.length === 0) throw new GameError("not_found", "Aucune question disponible");
      const session = createSurvivalSession({
        id: crypto.randomUUID(),
        themeId: theme.id,
        queue,
        now: clock(),
        lives: cfg.lives,
        timeLimitSeconds: cfg.timeLimitSeconds,
        readingDelayMs: cfg.readingDelayMs,
      });
      await store.create({ session, ownerId: userId });
      return {
        gameId: session.id,
        themeId: theme.id,
        mode: "survival" as const,
        questionCount: queue.length,
        lives: cfg.lives,
        timeLimitSeconds: session.timeLimitSeconds,
        countdownSeconds: cfg.countdownSeconds,
      };
    },

    async next(gameId: string, userId: string | null) {
      // Survival loads its next questions before the atomic update (which must stay synchronous).
      const peek = await store.get(gameId);
      if (!peek) throw new GameError("not_found");
      authorize(peek, userId);
      const ids = upcomingQuestionIds(peek.session, 4);
      const loaded = new Map(ids.length ? (await getQuestionsByIds(peek.session.themeId, ids)).map((q) => [q.id, q]) : []);

      let game: StoredGame | undefined;
      const question = await store.update(gameId, (g) => {
        authorize(g, userId);
        game = g;
        return serveNext(g.session, clock(), { draw: (id) => loaded.get(id) });
      });
      if (game!.session.status === "finished") await record(game!);
      return { question, finished: game!.session.status === "finished" };
    },

    async answer(gameId: string, index: number, optionId: string | null, userId: string | null) {
      let game: StoredGame | undefined;
      const result = await store.update(gameId, (g) => {
        authorize(g, userId);
        game = g;
        return submitAnswer(g.session, index, optionId, clock());
      });
      if (result.isLast && !result.duplicate) await record(game!);
      return result;
    },

    async summary(gameId: string, userId: string | null) {
      const game = await store.get(gameId);
      if (!game) throw new GameError("not_found");
      authorize(game, userId);
      const summary = summarize(game.session);
      await record(game); // idempotent safety net
      let progress: ProgressEvent[] | null = null;
      if (game.ownerId && playerData?.gameEvents) {
        progress = await playerData.gameEvents(game.ownerId, gameId).catch(() => []);
      }
      return { ...summary, saved: Boolean(game.ownerId && playerData), progress };
    },
  };
}

export type GameService = ReturnType<typeof createGameService>;

let service: GameService | undefined;

/** The service for the current configuration: database when Supabase is set up, memory otherwise. */
export async function getGameService(): Promise<GameService> {
  if (service) return service;
  if (isDatabaseEnabled()) {
    const [{ databaseSessionStore }, playerData] = await Promise.all([
      import("./session-store.db"),
      import("./player-data.db"),
    ]);
    service = createGameService({ store: databaseSessionStore, playerData });
  } else {
    service = createGameService({ store: memorySessionStore });
  }
  return service;
}
