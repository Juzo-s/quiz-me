import "server-only";
import { getQuestionBank, getThemeBySlug } from "@/lib/data";
import { GAME_CONFIG } from "./config";
import {
  createSoloSession,
  GameError,
  serveNext,
  submitAnswer,
  summarize,
  type SoloSession,
} from "./engine";
import { selectQuestions } from "./select-questions";
import { memorySessionStore, type SessionStore } from "./session-store";

/** Application service used by the API route handlers. */
export function createGameService(store: SessionStore = memorySessionStore, clock = () => Date.now()) {
  const load = (id: string): SoloSession => {
    const s = store.get(id);
    if (!s) throw new GameError("not_found");
    return s;
  };

  return {
    startSolo(themeSlug: string, recentlySeen: string[] = []) {
      const theme = getThemeBySlug(themeSlug);
      if (!theme || !theme.modes.solo) throw new GameError("not_found", "Thème introuvable");
      const cfg = GAME_CONFIG.solo;
      const questions = selectQuestions(getQuestionBank(theme.id), {
        count: cfg.questionCount,
        distribution: cfg.difficultyDistribution,
        recentlySeen: new Set(recentlySeen.slice(0, 500)),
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
      store.set(session);
      return {
        gameId: session.id,
        themeId: theme.id,
        questionCount: session.questions.length,
        timeLimitSeconds: session.timeLimitSeconds,
        countdownSeconds: cfg.countdownSeconds,
      };
    },
    next(gameId: string) {
      const s = load(gameId);
      const question = serveNext(s, clock());
      return { question, finished: s.status === "finished" };
    },
    answer(gameId: string, index: number, optionId: string | null) {
      return submitAnswer(load(gameId), index, optionId, clock());
    },
    summary(gameId: string) {
      return summarize(load(gameId));
    },
  };
}

export const gameService = createGameService();
