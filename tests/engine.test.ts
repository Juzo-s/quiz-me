import { describe, expect, it } from "vitest";
import { createSoloSession, serveNext, submitAnswer, summarize, GameError } from "@/lib/game/engine";
import { getQuestionBank } from "@/lib/data";
import { seededRng } from "@/lib/game/random";

function newGame(now = 0) {
  const questions = getQuestionBank("th-culture").slice(0, 8);
  return createSoloSession({ id: "g1", themeId: "th-culture", questions, now, rng: seededRng(7), timeLimitSeconds: 10 });
}

describe("solo engine", () => {
  it("never exposes the correct answer in served questions", () => {
    const s = newGame();
    const q = serveNext(s, 1000)!;
    const json = JSON.stringify(q);
    expect(json).not.toContain("correct");
    expect(q.options).toHaveLength(4);
    // Option ids are per-session, not the stable bank ids.
    expect(q.options.every((o) => !o.id.startsWith("th-"))).toBe(true);
  });

  it("scores with server time and locks the first answer", () => {
    const s = newGame();
    serveNext(s, 0);
    const correctId = s.questions[0].correctOptionId;
    const r1 = submitAnswer(s, 0, correctId, 2000);
    expect(r1).toMatchObject({ correct: true, points: 900, duplicate: false });
    const wrong = s.questions[0].options.find((o) => o.id !== correctId)!.id;
    const r2 = submitAnswer(s, 0, wrong, 2500);
    expect(r2).toMatchObject({ correct: true, points: 900, duplicate: true });
  });

  it("gives 0 for late answers beyond the grace window", () => {
    const s = newGame();
    serveNext(s, 0);
    const r = submitAnswer(s, 0, s.questions[0].correctOptionId, 12_000);
    expect(r).toMatchObject({ correct: false, timedOut: true, points: 0 });
  });

  it("refuses to skip a question still in progress, then auto-expires it", () => {
    const s = newGame();
    serveNext(s, 0);
    expect(() => serveNext(s, 3000)).toThrow(GameError);
    const q2 = serveNext(s, 11_000);
    expect(q2?.index).toBe(1);
    expect(s.questions[0].answer?.timedOut).toBe(true);
  });

  it("rejects answers for another question or an unknown option", () => {
    const s = newGame();
    serveNext(s, 0);
    expect(() => submitAnswer(s, 3, null, 100)).toThrow(GameError);
    expect(() => submitAnswer(s, 0, "nope", 100)).toThrow(GameError);
  });

  it("produces a summary after the last question", () => {
    const s = newGame();
    let t = 0;
    for (let i = 0; i < 8; i++) {
      serveNext(s, t);
      submitAnswer(s, i, s.questions[i].correctOptionId, t + 1000);
      t += 5000;
    }
    const sum = summarize(s);
    expect(sum.totalScore).toBe(8 * 950);
    expect(sum.correctCount).toBe(8);
    expect(sum.perfect).toBe(true);
    expect(sum.averageResponseTime).toBe(1);
    expect(() => serveNext(s, t)).toThrow(GameError);
  });
});
