import type { RateRule } from "./config";

/**
 * Fixed-window counter, pure so it can be tested. `windowStart` is the start
 * of the current window in ms.
 */
export interface WindowCount {
  windowStart: number;
  count: number;
}

export interface RateDecision {
  ok: boolean;
  /** Seconds until the window resets (0 when allowed). */
  retryAfter: number;
}

export function windowStartOf(now: number, rule: RateRule): number {
  const size = rule.windowSeconds * 1000;
  return Math.floor(now / size) * size;
}

export function decide(count: number, windowStart: number, now: number, rule: RateRule): RateDecision {
  if (count <= rule.limit) return { ok: true, retryAfter: 0 };
  return { ok: false, retryAfter: Math.max(1, Math.ceil((windowStart + rule.windowSeconds * 1000 - now) / 1000)) };
}

/** Counts one hit in `store` and decides. Old windows are dropped as they are met. */
export function hitMemory(store: Map<string, WindowCount>, key: string, now: number, rule: RateRule): RateDecision {
  const start = windowStartOf(now, rule);
  const k = `${rule.id}:${key}`;
  const cur = store.get(k);
  const next = cur && cur.windowStart === start ? { windowStart: start, count: cur.count + 1 } : { windowStart: start, count: 1 };
  store.set(k, next);
  if (store.size > 50_000) {
    for (const [key2, v] of store) if (v.windowStart < start) store.delete(key2);
  }
  return decide(next.count, start, now, rule);
}
