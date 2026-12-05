import "server-only";
import { getAdminClient } from "@/lib/supabase/server";
import type { Grant, ProgressState } from "./missions";

/** Database access for missions, QP and cosmetics. Server only (secret key). */

export async function loadProgress(userId: string): Promise<{ state: ProgressState; revision: number } | null> {
  const { data, error } = await getAdminClient()
    .from("player_progress")
    .select("state, revision")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`player_progress.select: ${error.message}`);
  return data ? { state: data.state as ProgressState, revision: data.revision as number } : null;
}

/** Saves if nobody else saved since `revision` was read (null = row did not exist). */
export async function saveProgress(userId: string, state: ProgressState, revision: number | null): Promise<boolean> {
  const db = getAdminClient();
  if (revision === null) {
    const { error } = await db.from("player_progress").insert({ user_id: userId, state, revision: 1 });
    if (!error) return true;
    if (error.code === "23505") return false; // created concurrently
    throw new Error(`player_progress.insert: ${error.message}`);
  }
  const { data, error } = await db
    .from("player_progress")
    .update({ state, revision: revision + 1, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("revision", revision)
    .select("user_id");
  if (error) throw new Error(`player_progress.update: ${error.message}`);
  return data.length === 1;
}

/** Credits a reward once. False if this ref was already credited. */
export async function grantReward(userId: string, g: Grant): Promise<boolean> {
  const { data, error } = await getAdminClient().rpc("grant_reward", {
    p_user: userId,
    p_ref: g.ref,
    p_qp: g.qp,
    p_xp: g.xp,
    p_cosmetics: g.cosmetics,
    p_reason: g.reason,
  });
  if (error) throw new Error(`grant_reward: ${error.message}`);
  return data === true;
}

/** Refs already credited that matter for the current view (today, this week, permanent rewards). */
export async function claimedRefs(userId: string, date: string, week: string): Promise<Set<string>> {
  const { data, error } = await getAdminClient()
    .from("qp_ledger")
    .select("ref")
    .eq("user_id", userId)
    .or([`ref.like."d:${date}:*"`, `ref.eq."dc:${date}"`, `ref.like."w:${week}:*"`, `ref.eq."wc:${week}"`, `ref.like."m:*"`, `ref.like."a:*"`].join(","))
    .limit(5000);
  if (error) throw new Error(`qp_ledger.select: ${error.message}`);
  return new Set(data.map((r) => r.ref as string));
}

export async function walletBalance(userId: string): Promise<number> {
  const { data, error } = await getAdminClient().from("user_wallets").select("balance").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`user_wallets.select: ${error.message}`);
  return Number(data?.balance ?? 0);
}

export async function ownedCosmetics(userId: string): Promise<string[]> {
  const { data, error } = await getAdminClient()
    .from("user_cosmetics")
    .select("cosmetic_id")
    .eq("user_id", userId)
    .order("unlocked_at", { ascending: false });
  if (error) throw new Error(`user_cosmetics.select: ${error.message}`);
  return data.map((r) => r.cosmetic_id as string);
}

export async function equipped(userId: string): Promise<{ frame: string | null; title: string | null }> {
  const { data, error } = await getAdminClient()
    .from("profiles")
    .select("equipped_frame, equipped_title")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error(`profiles.select: ${error.message}`);
  return { frame: data?.equipped_frame ?? null, title: data?.equipped_title ?? null };
}

export async function setEquipped(userId: string, patch: { equipped_frame?: string | null; equipped_title?: string | null }) {
  const { error } = await getAdminClient().from("profiles").update(patch).eq("id", userId);
  if (error) throw new Error(`profiles.update: ${error.message}`);
}

export async function themeMasteryCounts(userId: string, themeId: string): Promise<{ distinct: number; total: number }> {
  const { data, error } = await getAdminClient().rpc("theme_mastery_counts", { p_user: userId, p_theme: themeId });
  if (error) throw new Error(`theme_mastery_counts: ${error.message}`);
  const row = (Array.isArray(data) ? data[0] : data) as { distinct_correct: number; total: number } | undefined;
  return { distinct: row?.distinct_correct ?? 0, total: row?.total ?? 0 };
}

/** Existing statistics, to start the counters of players who played before Phase 6. */
export async function existingStats(userId: string) {
  const db = getAdminClient();
  const [stats, themes, perfect] = await Promise.all([
    db.from("user_statistics").select("games_played, correct_answers, answered_questions, perfect_games").eq("user_id", userId).maybeSingle(),
    db.from("user_theme_statistics").select("theme_id, games_played, correct_answers").eq("user_id", userId),
    db.rpc("theme_perfect_counts", { p_user: userId }),
  ]);
  const error = stats.error ?? themes.error ?? perfect.error;
  if (error) throw new Error(`existing stats: ${error.message}`);
  const perfectBy = new Map(((perfect.data ?? []) as Array<{ theme_id: string; perfect: number }>).map((r) => [r.theme_id, r.perfect]));
  return {
    games: stats.data?.games_played ?? 0,
    correct: stats.data?.correct_answers ?? 0,
    answered: stats.data?.answered_questions ?? 0,
    perfect: stats.data?.perfect_games ?? 0,
    themes: (themes.data ?? []).map((t) => ({
      themeId: t.theme_id as string,
      games: t.games_played as number,
      correct: t.correct_answers as number,
      perfect: perfectBy.get(t.theme_id as string) ?? 0,
    })),
  };
}
