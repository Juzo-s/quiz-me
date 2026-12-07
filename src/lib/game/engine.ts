import "server-only";
import type { Difficulty, PublicQuestion, Question, QuestionOption } from "@/lib/types";
import { xpForGame, xpForSurvival } from "@/lib/progression/config";
import { GAME_CONFIG } from "./config";
import { shuffle, type Rng } from "./random";
import { calculateScore } from "./scoring";

/**
 * Server-authoritative game engine for solo and survival games.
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
export type GameMode = "solo" | "survival";

/** Survival only: lives left and the ids of the questions still to come. */
export interface SurvivalState {
  lives: number;
  maxLives: number;
  /** Question ids not served yet, in order. The questions are loaded one by one. */
  queue: string[];
  /** True when the run ended because the theme had no question left. */
  exhausted: boolean;
}

export interface SoloSession {
  id: string;
  mode: GameMode;
  themeId: string;
  createdAt: number;
  timeLimitSeconds: number;
  questions: SessionQuestion[];
  current: number;
  status: SessionStatus;
  /** Question shown alone before answers are accepted. */
  readingDelayMs: number;
  survival?: SurvivalState;
}

/** Any game run by this engine (solo and survival share the same rules per question). */
export type GameSession = SoloSession;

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

function prepare(question: Question, rng: Rng): SessionQuestion {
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
    questions: params.questions.map((q) => prepare(q, rng)),
  };
}

/**
 * A survival run starts with an ordered queue of question ids; each question is
 * loaded and added when it is served (see `serveNext`'s `draw`).
 */
export function createSurvivalSession(params: {
  id: string;
  themeId: string;
  queue: string[];
  now: number;
  lives?: number;
  timeLimitSeconds?: number;
  readingDelayMs?: number;
}): SoloSession {
  const cfg = GAME_CONFIG.survival;
  const lives = params.lives ?? cfg.lives;
  return {
    id: params.id,
    mode: "survival",
    themeId: params.themeId,
    createdAt: params.now,
    timeLimitSeconds: params.timeLimitSeconds ?? cfg.timeLimitSeconds,
    readingDelayMs: params.readingDelayMs ?? cfg.readingDelayMs,
    current: -1,
    status: "ready",
    questions: [],
    survival: { lives, maxLives: lives, queue: [...params.queue], exhausted: false },
  };
}

/** Ids the next `serveNext` may need to load (survival), so the caller can fetch them first. */
export function upcomingQuestionIds(s: SoloSession, count = 3): string[] {
  return s.survival ? s.survival.queue.slice(0, count) : [];
}

/** Stores the answer and, in survival, takes a life for a wrong answer or a timeout. */
function lock(s: SoloSession, q: SessionQuestion, answer: AnswerRecord) {
  q.answer = answer;
  if (s.survival && !answer.correct) s.survival.lives = Math.max(0, s.survival.lives - 1);
}

/** True once the answered current question is the last one of the game. */
function isOver(s: SoloSession, index: number): boolean {
  if (s.survival) return s.survival.lives <= 0 || s.survival.queue.length === 0;
  return index === s.questions.length - 1;
}

const graceSeconds = () => GAME_CONFIG.latencyGraceMs / 1000;

/** Records a timeout on the current question if its time (plus grace) is over. */
function expireCurrent(s: SoloSession, now: number) {
  const q = s.questions[s.current];
  if (!q || q.answer || q.servedAt === undefined) return;
  const elapsed = (now - q.servedAt) / 1000;
  if (elapsed > s.timeLimitSeconds + graceSeconds()) {
    lock(s, q, {
      optionId: null,
      responseTime: s.timeLimitSeconds,
      correct: false,
      points: 0,
      timedOut: true,
      answeredAt: now,
    });
  }
}

/**
 * Serves the next question and starts its server-side timer.
 * Survival: `draw` loads a queued question by id (undefined = no longer
 * available, skipped). Returns null when the game is over.
 */
export function serveNext(
  s: SoloSession,
  now: number,
  opts: { draw?: (id: string) => Question | undefined; rng?: Rng } = {},
): PublicQuestion | null {
  if (s.status === "finished") throw new GameError("finished");
  if (s.current >= 0) {
    expireCurrent(s, now);
    // A repeated /next (double click, network retry) gets the open question again
    // instead of an error. Its timer is not reset.
    if (!s.questions[s.current].answer) return toPublic(s, s.current);
  }
  if (s.survival) {
    const sv = s.survival;
    let next: Question | undefined;
    while (sv.lives > 0 && !next && sv.queue.length > 0) next = opts.draw?.(sv.queue.shift()!);
    if (!next) {
      if (sv.lives > 0) sv.exhausted = true;
      s.status = "finished";
      return null;
    }
    s.questions.push(prepare(next, opts.rng ?? Math.random));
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
    lives: s.survival?.lives,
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
  /** Survival: lives left after this answer. */
  lives?: number;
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
    lock(s, q, {
      optionId: timedOut ? null : optionId,
      responseTime: timedOut ? s.timeLimitSeconds : responseTime,
      correct,
      points: correct ? calculateScore(true, responseTime, s.timeLimitSeconds) : 0,
      timedOut,
      answeredAt: now,
    });
  }

  const isLast = isOver(s, index);
  if (isLast) {
    s.status = "finished";
    if (s.survival && s.survival.lives > 0) s.survival.exhausted = true;
  }
  const a = q.answer!;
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
    lives: s.survival?.lives,
  };
}

export function totalScore(s: SoloSession): number {
  return s.questions.reduce((sum, q) => sum + (q.answer?.points ?? 0), 0);
}

export interface GameSummary {
  gameId: string;
  themeId: string;
  mode: GameMode;
  /** Survival only. */
  survival?: { livesLeft: number; maxLives: number; exhausted: boolean };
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
    mode: s.mode,
    survival: s.survival && { livesLeft: s.survival.lives, maxLives: s.survival.maxLives, exhausted: s.survival.exhausted },
    totalScore: totalScore(s),
    maxScore: n * (GAME_CONFIG.scoring.basePoints + GAME_CONFIG.scoring.maxSpeedBonus),
    correctCount,
    questionCount: n,
    averageResponseTime: answered.length
      ? round2(answered.reduce((t, q) => t + q.answer!.responseTime, 0) / answered.length)
      : null,
    xpEarned: s.mode === "survival" ? xpForSurvival(correctCount) : xpForGame(correctCount, n),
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
