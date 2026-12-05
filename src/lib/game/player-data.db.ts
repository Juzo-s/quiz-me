import "server-only";
import { getAdminClient } from "@/lib/supabase/server";
import type { SoloResultPayload } from "./result-payload";

/** Question ids this player saw most recently on a theme (anti-repetition). */
export async function recentQuestionIds(userId: string, themeId: string, limit = 64): Promise<string[]> {
  const { data, error } = await getAdminClient()
    .from("player_question_history")
    .select("question_id, questions!inner(theme_id)")
    .eq("user_id", userId)
    .eq("questions.theme_id", themeId)
    .order("last_seen_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`player_question_history: ${error.message}`);
  return data.map((r) => r.question_id as string);
}

/** Stores a finished match for its owner. Idempotent: returns false if already recorded. */
export async function recordSoloResult(matchId: string, payload: SoloResultPayload): Promise<boolean> {
  const { data, error } = await getAdminClient().rpc("record_solo_result", {
    p_match_id: matchId,
    p_result: payload,
  });
  if (error) throw new Error(`record_solo_result: ${error.message}`);
  return data === true;
}

export { recordGameProgress as recordProgress, gameEvents } from "@/lib/progression/service";
