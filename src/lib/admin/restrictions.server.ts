import "server-only";
import { getAdminClient } from "@/lib/supabase/server";

/** Ban and mute of a player, read on the server before any protected action. */

export interface Sanction {
  until: string;
  reason: string | null;
}

export interface Restriction {
  banned: Sanction | null;
  muted: Sanction | null;
}

export const NO_RESTRICTION: Restriction = { banned: null, muted: null };

function active(until: string | null, reason: string | null, now: number): Sanction | null {
  return until && new Date(until).getTime() > now ? { until, reason } : null;
}

export function toRestriction(
  row: { banned_until: string | null; ban_reason: string | null; muted_until: string | null; mute_reason: string | null } | null,
  now = Date.now(),
): Restriction {
  if (!row) return NO_RESTRICTION;
  return { banned: active(row.banned_until, row.ban_reason, now), muted: active(row.muted_until, row.mute_reason, now) };
}

/**
 * Current restriction. If the table is missing (migration not run yet) the
 * player is treated as unrestricted, so the site keeps working.
 */
export async function getRestriction(userId: string): Promise<Restriction> {
  const { data, error } = await getAdminClient()
    .from("user_restrictions")
    .select("banned_until, ban_reason, muted_until, mute_reason")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    if (error.code !== "42P01" && error.code !== "PGRST205") console.error("user_restrictions", error.message);
    return NO_RESTRICTION;
  }
  return toRestriction(data);
}

export async function isBanned(userId: string): Promise<boolean> {
  return (await getRestriction(userId)).banned !== null;
}
