import { describe, expect, it } from "vitest";
import { mapQuestion, mapTheme, type QuestionRow } from "@/lib/data/rows";
import { buildSoloResultPayload } from "@/lib/game/result-payload";
import { createSoloSession, serveNext, submitAnswer } from "@/lib/game/engine";
import { seededRng } from "@/lib/game/random";
import { getQuestionBank } from "./demo-bank";

const row = (opts: QuestionRow["question_options"]): QuestionRow => ({
  id: "q1", theme_id: "t1", subcategory: null, prompt: "Quelle est la capitale ?", difficulty: "easy",
  image_url: null, explanation: null, source: "Atlas", locale: "fr", status: "published", version: 2,
  created_at: "2026-12-04T00:00:00Z", updated_at: "2026-12-04T00:00:00Z", question_options: opts,
});

describe("database rows", () => {
  it("maps a valid question and orders options by position", () => {
    const q = mapQuestion(row([
      { id: "c", position: 2, text: "C", is_correct: false },
      { id: "a", position: 0, text: "A", is_correct: true },
      { id: "d", position: 3, text: "D", is_correct: false },
      { id: "b", position: 1, text: "B", is_correct: false },
    ]))!;
    expect(q.options.map((o) => o.id)).toEqual(["a", "b", "c", "d"]);
    expect(q.correctOptionId).toBe("a");
    expect(q.version).toBe(2);
  });

  it("drops malformed questions instead of serving them", () => {
    expect(mapQuestion(row([{ id: "a", position: 0, text: "A", is_correct: true }]))).toBeNull();
    expect(mapQuestion(row([0, 1, 2, 3].map((i) => ({ id: `o${i}`, position: i, text: "x", is_correct: i < 2 }))))).toBeNull();
  });

  it("maps theme rows", () => {
    const t = mapTheme({
      id: "th", slug: "s", category_id: "c", name: "N", short_description: "", description: "",
      visual: { hue: 1, icon: "Globe", pattern: "dots" }, status: "published", is_featured: false,
      popularity: 3, mode_solo: true, mode_duel: false, mode_survival: true, created_at: "2026-11-28T10:00:00+00:00",
    });
    expect(t).toMatchObject({ categoryId: "c", createdAt: "2026-11-28", modes: { solo: true, duel: false, survival: true } });
  });
});

describe("solo result payload", () => {
  it("records server-side numbers and a snapshot of each question", () => {
    const questions = getQuestionBank("th-culture").slice(0, 2);
    const s = createSoloSession({ id: "g", themeId: "th-culture", questions, now: 0, rng: seededRng(1), timeLimitSeconds: 10, readingDelayMs: 0 });
    serveNext(s, 0);
    submitAnswer(s, 0, s.questions[0].correctOptionId, 2000);
    serveNext(s, 3000);
    submitAnswer(s, 1, null, 14000);
    const p = buildSoloResultPayload(s);
    expect(p).toMatchObject({ score: 900, correctCount: 1, questionCount: 2 });
    expect(p.questions[0]).toMatchObject({ correct: true, points: 900, servedAt: 0, answeredAt: 2000, questionVersion: 1 });
    expect(p.questions[1]).toMatchObject({ correct: false, timedOut: true, optionId: null });
    expect(p.questions[0].snapshot.correctOptionId).toBe(s.questions[0].correctOptionId);
  });
});
