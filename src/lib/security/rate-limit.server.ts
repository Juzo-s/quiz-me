import "server-only";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { isDatabaseEnabled } from "@/lib/supabase/config";
import type { RateRule } from "./config";
import { decide, hitMemory, windowStartOf, type RateDecision, type WindowCount } from "./rate-limit";

const g = globalThis as unknown as { __qmRate?: Map<string, WindowCount> };
const memory = (g.__qmRate ??= new Map());
let warned = false;

/** The caller's IP address as seen by the hosting proxy (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Who a limit applies to: the account when signed in, else the IP address. */
export async function rateKey(userId: string | null): Promise<string> {
  return userId ? `u:${userId}` : `ip:${await clientIp()}`;
}

/**
 * Counts one request for `key` under `rule`. Shared rules count in the
 * database (`rate_limit_hit`); if it is unavailable (migration not run yet)
 * the memory counter is used instead, so a missing table never blocks play.
 */
export async function rateLimit(rule: RateRule, key: string, now = Date.now()): Promise<RateDecision> {
  if (rule.shared && isDatabaseEnabled()) {
    try {
      const { getAdminClient } = await import("@/lib/supabase/server");
      const start = windowStartOf(now, rule);
      const { data, error } = await getAdminClient().rpc("rate_limit_hit", {
        p_key: `${rule.id}:${key}`,
        p_window_start: new Date(start).toISOString(),
      });
      if (error) throw new Error(error.message);
      return decide(Number(data), start, now, rule);
    } catch (err) {
      if (!warned) console.warn("rate_limit_hit unavailable, using memory:", (err as Error).message);
      warned = true;
    }
  }
  return hitMemory(memory, key, now, rule);
}

export function tooManyRequests(d: RateDecision) {
  return NextResponse.json(
    { error: "rate_limited", message: "Trop de requêtes. Réessaie dans un instant." },
    { status: 429, headers: { "Retry-After": String(d.retryAfter), "Cache-Control": "no-store" } },
  );
}
