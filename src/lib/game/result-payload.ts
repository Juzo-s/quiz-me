import { summarize, type SoloSession } from "./engine";

/**
 * Shape sent to the `record_solo_result` SQL function when a game ends. Every
 * number comes from the server-side session, never from the browser. Each
 * question is stored as a snapshot so history stays exact if it is edited later.
 */
export interface SoloResultPayload {
  score: number;
  correctCount: number;
  questionCount: number;
  xp: number;
  averageResponseTime: number | null;
  questions: Array<{
    index: number;
    questionId: string;
    questionVersion: number;
    snapshot: {
      prompt: string;
      difficulty: string;
      options: Array<{ id: string; text: string }>;
      correctOptionId: string;
      explanation?: string;
      source: string;
    };
    optionId: string | null;
    correct: boolean;
    timedOut: boolean;
    points: number;
    responseTime: number;
    servedAt: number | null;
    answeredAt: number | null;
  }>;
}

export function buildSoloResultPayload(s: SoloSession): SoloResultPayload {
  const summary = summarize(s);
  return {
    score: summary.totalScore,
    correctCount: summary.correctCount,
    questionCount: summary.questionCount,
    xp: summary.xpEarned,
    averageResponseTime: summary.averageResponseTime,
    questions: s.questions.map((q, index) => ({
      index,
      questionId: q.question.id,
      questionVersion: q.question.version,
      snapshot: {
        prompt: q.question.prompt,
        difficulty: q.question.difficulty,
        options: q.options,
        correctOptionId: q.correctOptionId,
        explanation: q.question.explanation,
        source: q.question.source,
      },
      optionId: q.answer?.optionId ?? null,
      correct: q.answer?.correct ?? false,
      timedOut: q.answer?.timedOut ?? true,
      points: q.answer?.points ?? 0,
      responseTime: summary.questions[index].responseTime,
      servedAt: q.servedAt ?? null,
      answeredAt: q.answer?.answeredAt ?? null,
    })),
  };
}
