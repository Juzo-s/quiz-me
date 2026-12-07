import { describe, expect, it, vi } from "vitest";
import { createGameService, type PlayerData } from "@/lib/game/service";
import { memorySessionStore } from "@/lib/game/session-store";
import { GameError } from "@/lib/game/engine";

vi.mock("@/lib/data", async () => {
  const bank = await import("./demo-bank");
  return {
    getThemeBySlug: async (slug: string) =>
      slug === "culture-generale" ? { id: "th-culture", slug, modes: { solo: true, survival: true } } : undefined,
    getQuestionBank: async (id: string) => bank.getQuestionBank(id),
    getQuestionsByIds: async (id: string, ids: string[]) => bank.getQuestionBank(id).filter((q) => ids.includes(q.id)),
  };
});

function setup() {
  let now = Date.now();
  const playerData: PlayerData = {
    recentQuestionIds: vi.fn(async () => []),
    recordSoloResult: vi.fn(async () => true),
  };
  const service = createGameService({ store: memorySessionStore, playerData, clock: () => now });
  return { service, playerData, tick: (ms: number) => (now += ms) };
}

describe("game service", () => {
  it("only lets the owner play a signed-in game", async () => {
    const { service } = setup();
    const g = await service.startSolo("culture-generale", "user-a");
    await expect(service.next(g.gameId, "user-b")).rejects.toBeInstanceOf(GameError);
    await expect(service.next(g.gameId, null)).rejects.toBeInstanceOf(GameError);
    await expect(service.next(g.gameId, "user-a")).resolves.toMatchObject({ finished: false });
  });

  it("uses server history for signed-in players and records the result once", async () => {
    const { service, playerData, tick } = setup();
    const g = await service.startSolo("culture-generale", "user-a", ["ignored"]);
    expect(playerData.recentQuestionIds).toHaveBeenCalledWith("user-a", "th-culture", 16);
    for (let i = 0; i < g.questionCount; i++) {
      await service.next(g.gameId, "user-a");
      tick(2000);
      await service.answer(g.gameId, i, null, "user-a");
      await service.answer(g.gameId, i, null, "user-a"); // retry is idempotent
    }
    expect(playerData.recordSoloResult).toHaveBeenCalledTimes(1);
    const summary = await service.summary(g.gameId, "user-a");
    expect(summary.saved).toBe(true);
  });

  it("does not record guest games", async () => {
    const { service, playerData } = setup();
    const g = await service.startSolo("culture-generale", null);
    await service.next(g.gameId, null);
    expect(playerData.recentQuestionIds).not.toHaveBeenCalled();
    expect(playerData.recordSoloResult).not.toHaveBeenCalled();
  });

  it("runs mission progress after recording, never failing the game, and returns the recap", async () => {
    const { service, playerData, tick } = setup();
    playerData.recordProgress = vi.fn(async () => {
      throw new Error("missions table missing");
    });
    playerData.gameEvents = vi.fn(async () => [{ kind: "qp" as const, label: "Partie terminée", qp: 10 }]);
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const g = await service.startSolo("culture-generale", "user-a");
    for (let i = 0; i < g.questionCount; i++) {
      await service.next(g.gameId, "user-a");
      tick(2000);
      await service.answer(g.gameId, i, null, "user-a");
    }
    expect(playerData.recordProgress).toHaveBeenCalledWith("user-a", expect.objectContaining({ id: g.gameId, status: "finished" }));
    const summary = await service.summary(g.gameId, "user-a");
    expect(summary.progress).toEqual([{ kind: "qp", label: "Partie terminée", qp: 10 }]);
    errors.mockRestore();
  });

  it("plays a survival run until the lives are gone and records it once", async () => {
    const { service, playerData, tick } = setup();
    const g = await service.startSurvival("culture-generale", "user-a");
    expect(g).toMatchObject({ mode: "survival", lives: 3 });
    let finished = false;
    let i = 0;
    while (!finished) {
      const { question } = await service.next(g.gameId, "user-a");
      if (!question) break;
      expect(JSON.stringify(question)).not.toContain("correct");
      tick(2000);
      const r = await service.answer(g.gameId, i++, null, "user-a"); // timeout = a life lost
      finished = r.isLast;
    }
    expect(i).toBe(3);
    expect(playerData.recordSoloResult).toHaveBeenCalledTimes(1);
    const summary = await service.summary(g.gameId, "user-a");
    expect(summary).toMatchObject({ mode: "survival", questionCount: 3, correctCount: 0, survival: { livesLeft: 0, exhausted: false } });
  });
});
