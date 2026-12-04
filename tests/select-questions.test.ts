import { describe, expect, it } from "vitest";
import { selectQuestions } from "@/lib/game/select-questions";
import { seededRng } from "@/lib/game/random";
import { getQuestionBank, listThemes } from "./demo-bank";
import { DIFFICULTIES, type Difficulty, type Question } from "@/lib/types";

const dist = { easy: 2, medium: 3, hard: 2, expert: 1 };

function fake(n: number, difficulty: Difficulty, prefix = difficulty): Question[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}-${i}`, themeId: "t", prompt: "?", difficulty, source: "test", locale: "fr",
    status: "published", version: 1, createdAt: "", updatedAt: "", correctOptionId: "a",
    options: [{ id: "a", text: "a" }, { id: "b", text: "b" }, { id: "c", text: "c" }, { id: "d", text: "d" }],
  }));
}

describe("selectQuestions", () => {
  it("follows the 2/3/2/1 distribution with no duplicates, ordered by difficulty", () => {
    const bank = getQuestionBank("th-jjk");
    const picked = selectQuestions(bank, { count: 8, distribution: dist, rng: seededRng(1) });
    expect(picked).toHaveLength(8);
    expect(new Set(picked.map((q) => q.id)).size).toBe(8);
    expect(picked.map((q) => q.difficulty)).toEqual([
      "easy", "easy", "medium", "medium", "medium", "hard", "hard", "expert",
    ]);
  });

  it("fills a missing difficulty from the nearest one", () => {
    const bank = [...fake(4, "easy"), ...fake(6, "medium"), ...fake(4, "hard")];
    const picked = selectQuestions(bank, { count: 8, distribution: dist, rng: seededRng(2) });
    expect(picked).toHaveLength(8);
    expect(picked.filter((q) => q.difficulty === "hard")).toHaveLength(3);
  });

  it("prefers questions not seen recently", () => {
    const bank = getQuestionBank("th-geo");
    const first = selectQuestions(bank, { count: 8, distribution: dist, rng: seededRng(3) });
    const seen = new Set(first.map((q) => q.id));
    const second = selectQuestions(bank, { count: 8, distribution: dist, recentlySeen: seen, rng: seededRng(4) });
    expect(second.filter((q) => seen.has(q.id))).toHaveLength(0);
  });

  it("excludes unpublished questions and stops when the bank is exhausted", () => {
    const bank = [...fake(2, "easy"), ...fake(3, "medium").map((q) => ({ ...q, status: "archived" as const }))];
    expect(selectQuestions(bank, { count: 8, distribution: dist })).toHaveLength(2);
  });
});

describe("demo question bank", () => {
  it("has at least 16 well-formed questions per theme, covering every difficulty", () => {
    for (const theme of listThemes()) {
      const bank = getQuestionBank(theme.id);
      expect(bank.length, theme.slug).toBeGreaterThanOrEqual(16);
      for (const level of DIFFICULTIES) {
        expect(bank.some((q) => q.difficulty === level), `${theme.slug} ${level}`).toBe(true);
      }
      for (const q of bank) {
        const texts = q.options.map((o) => o.text);
        expect(new Set(texts).size, q.id).toBe(4);
        expect(q.options.some((o) => o.id === q.correctOptionId), q.id).toBe(true);
      }
      expect(new Set(bank.map((q) => q.prompt)).size).toBe(bank.length);
      expect(new Set(bank.map((q) => q.id)).size).toBe(bank.length);
    }
  });

  it("keeps a balanced difficulty mix on full themes", () => {
    for (const theme of listThemes()) {
      const bank = getQuestionBank(theme.id);
      if (bank.length < 100) continue;
      for (const level of DIFFICULTIES) {
        const share = bank.filter((q) => q.difficulty === level).length / bank.length;
        expect(share, `${theme.slug} ${level}`).toBeGreaterThanOrEqual(0.08);
      }
    }
  });
});
