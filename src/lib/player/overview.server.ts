import "server-only";
import { getAdminClient } from "@/lib/supabase/server";

/** Server-side progression of one account, read from the database. */

export interface PlayerOverview {
  stats: {
    games: number;
    xp: number;
    bestScore: number;
    correct: number;
    answered: number;
    perfectGames: number;
    averageResponseTime: number | null;
    themesPlayed: number;
  };
  themes: Array<{ themeId: string; games: number; bestScore: number; xp: number; correct: number; answered: number }>;
  history: Array<{ matchId: string; themeId: string; score: number; correct: number; total: number; xp: number; finishedAt: string }>;
}

export async function getPlayerOverview(userId: string): Promise<PlayerOverview> {
  const db = getAdminClient();
  const [stats, themes, history, avg] = await Promise.all([
    db.from("user_statistics").select("*").eq("user_id", userId).maybeSingle(),
    db.from("user_theme_statistics").select("*").eq("user_id", userId).order("best_score", { ascending: false }),
    db.from("match_players")
      .select("match_id, theme_id, score, correct_count, question_count, xp_earned, finished_at")
      .eq("user_id", userId)
      .order("finished_at", { ascending: false })
      .limit(20),
    db.from("match_players").select("average_response_time").eq("user_id", userId).not("average_response_time", "is", null).limit(500),
  ]);
  const error = stats.error ?? themes.error ?? history.error ?? avg.error;
  if (error) throw new Error(`Lecture de la progression impossible : ${error.message}`);

  const s = stats.data;
  const times = (avg.data ?? []).map((r) => Number(r.average_response_time));
  return {
    stats: {
      games: s?.games_played ?? 0,
      xp: Number(s?.xp ?? 0),
      bestScore: s?.best_score ?? 0,
      correct: s?.correct_answers ?? 0,
      answered: s?.answered_questions ?? 0,
      perfectGames: s?.perfect_games ?? 0,
      averageResponseTime: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
      themesPlayed: themes.data?.length ?? 0,
    },
    themes: (themes.data ?? []).map((t) => ({
      themeId: t.theme_id,
      games: t.games_played,
      bestScore: t.best_score,
      xp: Number(t.xp),
      correct: t.correct_answers,
      answered: t.answered_questions,
    })),
    history: (history.data ?? []).map((h) => ({
      matchId: h.match_id,
      themeId: h.theme_id,
      score: h.score,
      correct: h.correct_count,
      total: h.question_count,
      xp: h.xp_earned,
      finishedAt: h.finished_at,
    })),
  };
}

/** One theme's stats for the theme page sidebar. */
export async function getPlayerThemeStats(userId: string, themeId: string) {
  const { data, error } = await getAdminClient()
    .from("user_theme_statistics")
    .select("games_played, best_score, xp, correct_answers, answered_questions")
    .eq("user_id", userId)
    .eq("theme_id", themeId)
    .maybeSingle();
  if (error) throw new Error(`user_theme_statistics: ${error.message}`);
  return {
    games: data?.games_played ?? 0,
    bestScore: data?.best_score ?? 0,
    xp: Number(data?.xp ?? 0),
    correct: data?.correct_answers ?? 0,
    answered: data?.answered_questions ?? 0,
  };
}
