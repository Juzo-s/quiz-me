import { describe, expect, it } from "vitest";
import { calculateScore, maxScore } from "@/lib/game/scoring";

describe("calculateScore", () => {
  it.each([
    [0, 1000],
    [1, 950],
    [2, 900],
    [5, 750],
    [8, 600],
    [9, 550],
  ])("correct answer after %ss scores %i", (t, expected) => {
    expect(calculateScore(true, t, 10)).toBe(expected);
  });

  it("gives 0 when time is up, wrong, or negative time is clamped", () => {
    expect(calculateScore(true, 10, 10)).toBe(0);
    expect(calculateScore(false, 1, 10)).toBe(0);
    expect(calculateScore(true, -3, 10)).toBe(1000);
  });

  it("caps a game at 8 000 points", () => {
    expect(maxScore(8)).toBe(8000);
  });
});
