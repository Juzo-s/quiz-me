import type { Difficulty, Question } from "@/lib/types";

/** Compact authoring format: the correct answer is always written first, the engine shuffles. */
export type RawQuestion = [
  difficulty: Difficulty,
  prompt: string,
  correct: string,
  wrong: [string, string, string],
  explanation?: string,
];

const DIFF: Record<string, Difficulty> = { E: "easy", M: "medium", H: "hard", X: "expert" };
export const d = (k: "E" | "M" | "H" | "X"): Difficulty => DIFF[k];

export function buildQuestions(themeId: string, source: string, raw: RawQuestion[]): Question[] {
  return raw.map(([difficulty, prompt, correct, wrong, explanation], i) => {
    const id = `${themeId}-q${String(i + 1).padStart(3, "0")}`;
    const options = [correct, ...wrong].map((text, j) => ({ id: `${id}-${"abcd"[j]}`, text }));
    return {
      id,
      themeId,
      prompt,
      options: options as Question["options"],
      correctOptionId: options[0].id,
      difficulty,
      explanation,
      source,
      locale: "fr",
      status: "published",
      version: 1,
      createdAt: "2026-12-04",
      updatedAt: "2026-12-04",
    };
  });
}
