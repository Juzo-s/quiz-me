import "server-only";
import type { Difficulty, PublicQuestion, Question, QuestionOption } from "@/lib/types";
import { xpForGame } from "@/lib/progression/config";
import { GAME_CONFIG } from "./config";
import { shuffle, type Rng } from "./random";
import { calculateScore } from "./scoring";

/**
 * Server-authoritative solo game engine.
 *
 * The engine is pure (time and randomness are injected) so it can be unit
 * tested and reused later by the real-time duel server. The browser only ever
 * receives `PublicQuestion`s; correct answers are revealed after an answer is
 * locked in.
 */

export interface AnswerRecord {
  optionId: string | null;
  responseTime: number;
  correct: boolean;
  points: number;
  timedOut: boolean;
  /** Server time the answer (or the timeout) was recorded. */
  answeredAt: number;
}

interface SessionQuestion {
  question: Question;
  /** Options in display order, with per-session ids (do not leak stable ids). */
  options: QuestionOption[];
  correctOptionId: string;
  /** Server time when the answer window opens (after the reading delay). */
  servedAt?: number;
  answer?: AnswerRecord;
}

export type SessionStatus = "ready" | "in_progress" | "finished";

export interface SoloSession {
  id: string;
  mode: "solo";
  themeId: string;
  createdAt: number;
  timeLimitSeconds: number;
  questions: SessionQuestion[];
  current: number;
  status: SessionStatus;
  /** Question shown alone before answers are accepted. */
  readingDelayMs: number;
}

export class GameError extends Error {
  constructor(
    public code:
      | "not_found"
      | "finished"
      | "question_in_progress"
      | "wrong_question"
      | "not_started"
      | "invalid_option"
      | "too_early"
      | "not_finished",
    message?: string,
  ) {
    super(message ?? code);
  }
}

export function createSoloSession(params: {
  id: string;
  themeId: string;
  questions: Question[];
  now: number;
  rng?: Rng;
  timeLimitSeconds?: number;
  readingDelayMs?: number;
}): SoloSession {
  const rng = params.rng ?? Math.random;
  return {
    id: params.id,
    mode: "solo",
    themeId: params.themeId,
    createdAt: params.now,
    timeLimitSeconds: params.timeLimitSeconds ?? GAME_CONFIG.solo.timeLimitSeconds,
    readingDelayMs: params.readingDelayMs ?? GAME_CONFIG.solo.readingDelayMs,
    current: -1,
    status: "ready",
    questions: params.questions.map((question) => {
      const opts = shuffle(question.options, rng).map((o, i) => ({
        id: `o${i}-${Math.floor(rng() * 1e9).toString(36)}`,
        text: o.text,
        _src: o.id,
      }));
      const correct = opts.find((o) => o._src === question.correctOptionId)!;
      return {
        question,
        options: opts.map(({ id, text }) => ({ id, text })),
        correctOptionId: correct.id,
      };
    }),
  };
}

const graceSeconds = () => GAME_CONFIG.latencyGraceMs / 1000;

/** Records a timeout on the current question if its time (plus grace) is over. */
function expireCurrent(s: SoloSession, now: number) {
  const q = s.questions[s.current];
  if (!q || q.answer || q.servedAt === undefined) return;
  const elapsed = (now - q.servedAt) / 1000;
  if (elapsed > s.timeLimitSeconds + graceSeconds()) {
    q.answer = {
      optionId: null,
      responseTime: s.timeLimitSeconds,
      correct: false,
      points: 0,
      timedOut: true,
      answeredAt: now,
    };
  }
}

/** Serves the next question and starts its server-side timer. */
export function serveNext(s: SoloSession, now: number): PublicQuestion | null {
  if (s.status === "finished") throw new GameError("finished");
  if (s.current >= 0) {
    expireCurrent(s, now);
    // A repeated /next (double click, network retry) gets the open question again
    // instead of an error. Its timer is not reset.
    if (!s.questions[s.current].answer) return toPublic(s, s.current);
  }
  s.current++;
  s.status = "in_progress";
  if (s.current >= s.questions.length) {
    s.status = "finished";
    return null;
  }
  const q = s.questions[s.current];
  q.servedAt = now + s.readingDelayMs;
  return toPublic(s, s.current);
}

export function toPublic(s: SoloSession, index: number): PublicQuestion {
  const q = s.questions[index];
  return {
    index,
    readingDelayMs: s.readingDelayMs,
    prompt: q.question.prompt,
    difficulty: q.question.difficulty,
    imageUrl: q.question.imageUrl,
    options: q.options,
  };
}

export interface AnswerResult {
  index: number;
  correct: boolean;
  timedOut: boolean;
  points: number;
  responseTime: number;
  correctOptionId: string;
  chosenOptionId: string | null;
  explanation?: string;
  totalScore: number;
  isLast: boolean;
  /** True when this exact answer had already been recorded (idempotent retry). */
  duplicate: boolean;
}

/**
 * Locks the answer for question `index`. `optionId === null` means the client
 * reports its timer ran out. Response time is measured by the server.
 */
export function submitAnswer(
  s: SoloSession,
  index: number,
  optionId: string | null,
  now: number,
): AnswerResult {
  if (s.current < 0) throw new GameError("not_started");
  if (index !== s.current) throw new GameError("wrong_question");
  const q = s.questions[index];
  if (!q || q.servedAt === undefined) throw new GameError("not_started");

  let duplicate = true;
  if (!q.answer) {
    duplicate = false;
    if (optionId !== null && !q.options.some((o) => o.id === optionId)) {
      throw new GameError("invalid_option");
    }
    // Answers are not accepted while the question is still in its reading phase.
    if (optionId !== null && now < q.servedAt - GAME_CONFIG.earlyToleranceMs) {
      throw new GameError("too_early");
    }
    const elapsed = Math.max(0, (now - q.servedAt) / 1000);
    const late = elapsed > s.timeLimitSeconds + graceSeconds();
    const timedOut = optionId === null || late;
    const correct = !timedOut && optionId === q.correctOptionId;
    // Inside the grace window the answer counts, scored at the limit boundary.
    const responseTime = Math.min(elapsed, s.timeLimitSeconds - 0.01);
    q.answer = {
      optionId: timedOut ? null : optionId,
      responseTime: timedOut ? s.timeLimitSeconds : responseTime,
      correct,
      points: correct ? calculateScore(true, responseTime, s.timeLimitSeconds) : 0,
      timedOut,
      answeredAt: now,
    };
  }

  const isLast = index === s.questions.length - 1;
  if (isLast) s.status = "finished";
  const a = q.answer;
  return {
    index,
    correct: a.correct,
    timedOut: a.timedOut,
    points: a.points,
    responseTime: round2(a.responseTime),
    correctOptionId: q.correctOptionId,
    chosenOptionId: a.optionId,
    explanation: q.question.explanation,
    totalScore: totalScore(s),
    isLast,
    duplicate,
  };
}

export function totalScore(s: SoloSession): number {
  return s.questions.reduce((sum, q) => sum + (q.answer?.points ?? 0), 0);
}

export interface GameSummary {
  gameId: string;
  themeId: string;
  totalScore: number;
  maxScore: number;
  correctCount: number;
  questionCount: number;
  averageResponseTime: number | null;
  xpEarned: number;
  perfect: boolean;
  questions: Array<{
    questionId: string;
    prompt: string;
    difficulty: Difficulty;
    options: QuestionOption[];
    correctOptionId: string;
    chosenOptionId: string | null;
    correct: boolean;
    timedOut: boolean;
    points: number;
    responseTime: number;
    explanation?: string;
  }>;
}

export function summarize(s: SoloSession): GameSummary {
  if (s.status !== "finished") throw new GameError("not_finished");
  const answered = s.questions.filter((q) => q.answer && !q.answer.timedOut);
  const correctCount = s.questions.filter((q) => q.answer?.correct).length;
  const n = s.questions.length;
  return {
    gameId: s.id,
    themeId: s.themeId,
    totalScore: totalScore(s),
    maxScore: n * (GAME_CONFIG.scoring.basePoints + GAME_CONFIG.scoring.maxSpeedBonus),
    correctCount,
    questionCount: n,
    averageResponseTime: answered.length
      ? round2(answered.reduce((t, q) => t + q.answer!.responseTime, 0) / answered.length)
      : null,
    xpEarned: xpForGame(correctCount, n),
    perfect: n > 0 && correctCount === n,
    questions: s.questions.map((q) => ({
      questionId: q.question.id,
      prompt: q.question.prompt,
      difficulty: q.question.difficulty,
      options: q.options,
      correctOptionId: q.correctOptionId,
      chosenOptionId: q.answer?.optionId ?? null,
      correct: q.answer?.correct ?? false,
      timedOut: q.answer?.timedOut ?? true,
      points: q.answer?.points ?? 0,
      responseTime: round2(q.answer?.responseTime ?? s.timeLimitSeconds),
      explanation: q.question.explanation,
    })),
  };
}

const round2 = (n: number) => Math.round(n * 100) / 100;
