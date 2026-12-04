import { GAME_CONFIG } from "./config";

/**
 * Points for one answer. Server-side only: the client never sends a score.
 *
 * A correct answer is worth between 500 and 1 000 points depending on speed.
 * Wrong, missing or late answers are worth 0.
 *
 * @param responseTime seconds between the question being served and the answer
 * @param timeLimit    seconds allowed for the question
 */
export function calculateScore(
  isCorrect: boolean,
  responseTime: number,
  timeLimit: number = GAME_CONFIG.solo.timeLimitSeconds,
): number {
  if (!isCorrect || responseTime >= timeLimit) return 0;

  const { basePoints, maxSpeedBonus } = GAME_CONFIG.scoring;
  const normalizedTime = Math.max(0, responseTime);
  const speedBonus = Math.max(0, maxSpeedBonus * (1 - normalizedTime / timeLimit));

  return Math.round(basePoints + speedBonus);
}

export function maxScore(questionCount: number): number {
  const { basePoints, maxSpeedBonus } = GAME_CONFIG.scoring;
  return questionCount * (basePoints + maxSpeedBonus);
}
