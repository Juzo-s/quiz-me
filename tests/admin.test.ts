import { describe, expect, it } from "vitest";
import { isPermanent, sanctionUntil, ADMIN_CONFIG } from "@/lib/admin/config";
import { isStaff, mayActOn, mayDo } from "@/lib/admin/permissions";
import { toRestriction } from "@/lib/admin/restrictions.server";
import { levelFromXp, totalXpForLevel } from "@/lib/progression/config";

const player = (id: string) => ({ id, roles: ["player"] as const });

describe("admin permissions", () => {
  it("only staff open the panel", () => {
    expect(isStaff(["player"])).toBe(false);
    // Content managers open the panel for the question back-office only.
    expect(isStaff(["player", "content_manager"])).toBe(true);
    expect(mayDo(["content_manager"], "manage_questions")).toBe(true);
    expect(mayDo(["content_manager"], "view_players")).toBe(false);
    expect(mayDo(["content_manager"], "ban")).toBe(false);
    expect(mayDo(["moderator"], "manage_questions")).toBe(false);
    expect(mayDo(["moderator"], "view_players")).toBe(true);
    expect(mayDo(["admin"], "manage_questions")).toBe(true);
    expect(isStaff(["player", "moderator"])).toBe(true);
    expect(isStaff(["player", "admin"])).toBe(true);
  });

  it("moderators sanction but do not touch rewards", () => {
    expect(mayDo(["moderator"], "ban")).toBe(true);
    expect(mayDo(["moderator"], "rename")).toBe(true);
    expect(mayDo(["moderator"], "adjust_qp")).toBe(false);
    expect(mayDo(["moderator"], "grant_frame")).toBe(false);
    expect(mayDo(["admin"], "adjust_qp")).toBe(true);
  });

  it("nobody sanctions themself, but an admin can reward themself", () => {
    const me = { id: "a", roles: ["player", "super_admin"] as const };
    expect(mayActOn(me, me, "ban")).toBe(false);
    expect(mayActOn(me, me, "rename")).toBe(false);
    expect(mayActOn(me, me, "adjust_qp")).toBe(true);
  });

  it("staff can only be acted on by a higher role", () => {
    const mod = { id: "m", roles: ["player", "moderator"] as const };
    const adm = { id: "a", roles: ["player", "admin"] as const };
    const sup = { id: "s", roles: ["player", "super_admin"] as const };
    expect(mayActOn(mod, player("p"), "ban")).toBe(true);
    expect(mayActOn(mod, adm, "ban")).toBe(false);
    expect(mayActOn(mod, { id: "m2", roles: ["moderator"] }, "ban")).toBe(false);
    expect(mayActOn(adm, mod, "ban")).toBe(true);
    expect(mayActOn(adm, sup, "mute")).toBe(false);
    expect(mayActOn(sup, adm, "ban")).toBe(true);
  });
});

describe("sanctions", () => {
  it("computes end dates", () => {
    const now = Date.UTC(2026, 0, 1);
    expect(sanctionUntil("24h", now)).toBe("2026-01-02T00:00:00.000Z");
    expect(sanctionUntil("perm", now)).toBe(ADMIN_CONFIG.permanentUntil);
    expect(isPermanent(sanctionUntil("perm", now)!)).toBe(true);
    expect(sanctionUntil("forever", now)).toBeNull();
  });

  it("ignores expired sanctions", () => {
    const now = Date.UTC(2026, 0, 1);
    const r = toRestriction(
      { banned_until: "2025-12-31T00:00:00Z", ban_reason: "old", muted_until: "2026-01-05T00:00:00Z", mute_reason: null },
      now,
    );
    expect(r.banned).toBeNull();
    expect(r.muted).toEqual({ until: "2026-01-05T00:00:00Z", reason: null });
    expect(toRestriction(null)).toEqual({ banned: null, muted: null });
  });
});

describe("theme level", () => {
  it("totalXpForLevel lands exactly on the level", () => {
    for (const level of [1, 2, 5, 17, 100]) {
      expect(levelFromXp(totalXpForLevel(level)).level).toBe(level);
      expect(levelFromXp(totalXpForLevel(level)).xpIntoLevel).toBe(0);
    }
    expect(totalXpForLevel(1)).toBe(0);
  });
});
