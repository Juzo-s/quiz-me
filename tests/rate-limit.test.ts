import { describe, expect, it } from "vitest";
import { hitMemory, windowStartOf, type WindowCount } from "@/lib/security/rate-limit";

const rule = { id: "t", limit: 3, windowSeconds: 60, shared: false };

describe("rate limit", () => {
  it("allows up to the limit per window, then reports when to retry", () => {
    const store = new Map<string, WindowCount>();
    const t0 = 120_000 + 10_000;
    expect([1, 2, 3].map(() => hitMemory(store, "ip:1", t0, rule).ok)).toEqual([true, true, true]);
    const blocked = hitMemory(store, "ip:1", t0, rule);
    expect(blocked).toEqual({ ok: false, retryAfter: 50 });
    // Other keys are independent.
    expect(hitMemory(store, "ip:2", t0, rule).ok).toBe(true);
    // A new window starts fresh.
    expect(hitMemory(store, "ip:1", t0 + 60_000, rule).ok).toBe(true);
  });

  it("aligns windows on their size", () => {
    expect(windowStartOf(185_000, rule)).toBe(180_000);
  });
});
