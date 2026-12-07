import { describe, expect, it } from "vitest";
import { createSurvivalSession, serveNext, submitAnswer, summarize, upcomingQuestionIds } from "@/lib/game/engine";
import { seededRng } from "@/lib/game/random";
import { buildSurvivalQueue } from "@/lib/game/select-questions";
import { DIFFICULTIES, type Question } from "@/lib/types";
import { getQuestionBank } from "./demo-bank";

const bank = getQuestionBank("th-culture");
const byId = new Map(bank.map((q) => [q.id, q]));
const stages = [
  { difficulty: "easy", count: 2 },
  { difficulty: "medium", count: 2 },
  { difficulty: "hard", count: 2 },
  { difficulty: "expert", count: 1 },
] as const;

function run(queue: string[], lives = 3) {
  return createSurvivalSession({ id: "s1", themeId: "th-culture", queue, now: 0, lives, timeLimitSeconds: 10, readingDelayMs: 0 });
}
const draw = (id: string) => byId.get(id);
const wrongOf = (s: ReturnType<typeof run>) => s.questions[s.current].options.find((o) => o.id !== s.questions[s.current].correctOptionId)!.id;

describe("survival queue", () => {
  it("uses every question once, difficulty rising along the stages", () => {
    const queue = buildSurvivalQueue(bank, { stages, maxQuestions: 999, rng: seededRng(3) });
    expect(new Set(queue).size).toBe(queue.length);
    expect(queue.length).toBe(bank.length);
    const diffs = queue.slice(0, 7).map((id) => byId.get(id)!.difficulty);
    expect(diffs).toEqual(["easy", "easy", "medium", "medium", "hard", "hard", "expert"]);
  });

  it("puts recently seen questions after fresh ones of the same difficulty", () => {
    const easy = bank.filter((q) => q.difficulty === "easy").map((q) => q.id);
    const seen = new Set(easy.slice(0, easy.length - 2));
    const queue = buildSurvivalQueue(bank, { stages, recentlySeen: seen, maxQuestions: 999, rng: seededRng(1) });
    expect(seen.has(queue[0])).toBe(false);
    expect(seen.has(queue[1])).toBe(false);
  });

  it("caps the run length and skips unpublished questions", () => {
    const withDraft: Question[] = [...bank, { ...bank[0], id: "draft-1", status: "draft" }];
    const queue = buildSurvivalQueue(withDraft, { stages, maxQuestions: 5 });
    expect(queue).toHaveLength(5);
    expect(queue).not.toContain("draft-1");
    expect(DIFFICULTIES).toContain(byId.get(queue[0])!.difficulty);
  });
});

describe("survival engine", () => {
  it("loads questions one at a time and loses a life per mistake or timeout", () => {
    const s = run(bank.map((q) => q.id));
    expect(upcomingQuestionIds(s, 2)).toEqual([bank[0].id, bank[1].id]);
    const q0 = serveNext(s, 0, { draw, rng: seededRng(2) })!;
    expect(q0.lives).toBe(3);
    expect(s.questions).toHaveLength(1);

    let r = submitAnswer(s, 0, s.questions[0].correctOptionId, 1000);
    expect(r).toMatchObject({ correct: true, lives: 3, isLast: false });

    serveNext(s, 2000, { draw });
    r = submitAnswer(s, 1, wrongOf(s), 3000);
    expect(r).toMatchObject({ correct: false, lives: 2, isLast: false });
    // A retried answer does not cost another life.
    expect(submitAnswer(s, 1, wrongOf(s), 3100)).toMatchObject({ duplicate: true, lives: 2 });

    serveNext(s, 4000, { draw });
    // No answer: the next /next expires it and takes a life.
    serveNext(s, 4000 + 11_000, { draw });
    expect(s.survival!.lives).toBe(1);
    expect(s.current).toBe(3);

    r = submitAnswer(s, 3, null, 16_000);
    expect(r).toMatchObject({ timedOut: true, lives: 0, isLast: true });
    expect(s.status).toBe("finished");
    const sum = summarize(s);
    expect(sum).toMatchObject({ mode: "survival", correctCount: 1, questionCount: 4, survival: { livesLeft: 0, maxLives: 3, exhausted: false } });
    expect(sum.xpEarned).toBe(30);
  });

  it("ends cleanly when the bank is exhausted", () => {
    const s = run([bank[0].id, "deleted-question", bank[1].id]);
    serveNext(s, 0, { draw });
    submitAnswer(s, 0, s.questions[0].correctOptionId, 500);
    const q = serveNext(s, 1000, { draw })!; // skips the missing question
    expect(q.index).toBe(1);
    const r = submitAnswer(s, 1, s.questions[1].correctOptionId, 1500);
    expect(r.isLast).toBe(true);
    expect(summarize(s)).toMatchObject({ perfect: true, survival: { exhausted: true, livesLeft: 3 } });
  });

  it("finishes without a question when every remaining one is gone", () => {
    const s = run([bank[0].id, "gone-1", "gone-2"]);
    serveNext(s, 0, { draw });
    submitAnswer(s, 0, s.questions[0].correctOptionId, 500);
    expect(serveNext(s, 1000, { draw })).toBeNull();
    expect(s.status).toBe("finished");
    expect(s.survival!.exhausted).toBe(true);
  });
});
