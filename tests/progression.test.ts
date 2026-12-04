import { describe, expect, it } from "vitest";
import { eloDelta, levelFromXp, rankForMmr, xpForGame, ELO_CONFIG } from "@/lib/progression/config";

describe("progression", () => {
  it("computes XP for a game", () => {
    expect(xpForGame(0, 8)).toBe(20);
    expect(xpForGame(8, 8)).toBe(20 + 80 + 40);
  });
  it("derives levels from XP", () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, xpIntoLevel: 0 });
    expect(levelFromXp(100).level).toBe(2);
  });
  it("maps MMR to ranks starting at Bronze", () => {
    expect(rankForMmr(ELO_CONFIG.startingMmr).id).toBe("bronze");
    expect(rankForMmr(2100).id).toBe("legend");
  });
  it("is zero-sum for equal players", () => {
    expect(eloDelta(1000, 1000, 1)).toBe(16);
    expect(eloDelta(1000, 1000, 0)).toBe(-16);
    expect(eloDelta(1000, 1000, 0.5)).toBe(0);
  });
});
