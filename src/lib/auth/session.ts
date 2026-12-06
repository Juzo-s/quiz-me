import "server-only";
import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { getPublicSupabaseEnv, isDatabaseEnabled } from "@/lib/supabase/config";
import { createSessionClient, getAdminClient } from "@/lib/supabase/server";
import { parseEnabledProviders, suggestUsername, type OAuthProviderInfo } from "./providers";
import { isRole, type Role } from "./roles";
import { isStaff } from "@/lib/admin/permissions";
import { getRestriction } from "@/lib/admin/restrictions.server";

/**
 * Data Access Layer for the signed-in user. Everything that needs "who is
 * this?" goes through here. The identity comes from a verified JWT
 * (`getClaims`), never from the browser.
 */

export interface Profile {
  id: string;
  username: string;
  countryCode: string;
  avatarHue: number;
  bio: string | null;
  createdAt: string;
  countryChangedAt: string;
}

export type Account =
  | { status: "unavailable" } // Supabase not configured: demo mode
  | { status: "guest" }
  | { status: "needs_profile"; userId: string; email: string | null; suggestedUsername: string | null }
  | { status: "signed_in"; userId: string; email: string | null; profile: Profile; roles: Role[] };

export function accountsEnabled(): boolean {
  return isDatabaseEnabled();
}

/** Social sign-in buttons to show: only providers configured in Supabase and listed in `AUTH_PROVIDERS`. */
export function enabledOAuthProviders(): OAuthProviderInfo[] {
  return accountsEnabled() ? parseEnabledProviders(process.env.AUTH_PROVIDERS) : [];
}

/** Verified id of the signed-in user, or null. Cheap: the JWT is checked locally when possible. */
export const getUserId = cache(async (): Promise<string | null> => {
  if (!getPublicSupabaseEnv() || !isDatabaseEnabled()) return null;
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  return typeof sub === "string" ? sub : null;
});

export const getAccount = cache(async (): Promise<Account> => {
  if (!accountsEnabled()) return { status: "unavailable" };
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { status: "guest" };
  const userId = claims.sub;
  const email = typeof claims.email === "string" ? claims.email : null;

  const db = getAdminClient();
  const [profile, roles] = await Promise.all([
    db.from("profiles")
      .select("id, username, country_code, avatar_hue, bio, created_at, country_changed_at")
      .eq("id", userId)
      .maybeSingle(),
    db.from("user_roles").select("role").eq("user_id", userId),
  ]);
  if (profile.error) throw new Error(`profiles: ${profile.error.message}`);
  if (!profile.data) {
    // Social sign-in: offer the provider's name as a starting point for the pseudo.
    return { status: "needs_profile", userId, email, suggestedUsername: suggestUsername(claims.user_metadata) };
  }
  const p = profile.data;
  return {
    status: "signed_in",
    userId,
    email,
    roles: (roles.data ?? []).map((r) => r.role as string).filter(isRole),
    profile: {
      id: p.id,
      username: p.username,
      countryCode: p.country_code,
      avatarHue: p.avatar_hue,
      bio: p.bio,
      createdAt: p.created_at,
      countryChangedAt: p.country_changed_at,
    },
  };
});

/** What the header needs. Never includes tokens or private settings. */
export interface AccountSummary {
  status: Account["status"];
  username?: string;
  avatarHue?: number;
  email?: string | null;
  /** Quiz Points balance (signed in). */
  qp?: number;
  /** Equipped profile frame image. */
  frameSrc?: string | null;
  /** Can open the admin panel. */
  staff?: boolean;
  /** Active ban or mute, shown as a notice to the player. */
  banned?: { until: string; reason: string | null } | null;
  muted?: { until: string; reason: string | null } | null;
}

/** Balance and equipped frame. Missing tables (migration not run yet) must not break the header. */
async function accountLook(userId: string): Promise<{ qp: number; frameSrc: string | null }> {
  try {
    const progression = await import("@/lib/progression/service");
    const [qp, look] = await Promise.all([progression.getBalance(userId), progression.getEquippedLook(userId)]);
    return { qp, frameSrc: look.frameSrc };
  } catch (err) {
    unstable_rethrow(err);
    console.error("accountLook", err);
    return { qp: 0, frameSrc: null };
  }
}

export async function getAccountSummary(): Promise<AccountSummary> {
  let a: Account;
  try {
    a = await getAccount();
  } catch (err) {
    unstable_rethrow(err); // let Next.js handle prerender / dynamic signals
    console.error("getAccountSummary", err);
    return { status: "guest" };
  }
  if (a.status === "signed_in") {
    const [look, restriction] = await Promise.all([accountLook(a.userId), getRestriction(a.userId)]);
    return {
      status: a.status, username: a.profile.username, avatarHue: a.profile.avatarHue, email: a.email, ...look,
      staff: isStaff(a.roles), banned: restriction.banned, muted: restriction.muted,
    };
  }
  if (a.status === "needs_profile") return { status: a.status, email: a.email };
  return { status: a.status };
}
