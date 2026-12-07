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
    survivalBest: number;
    averageResponseTime: number | null;
    themesPlayed: number;
  };
  themes: Array<{ themeId: string; games: number; bestScore: number; xp: number; correct: number; answered: number }>;
  history: Array<{ matchId: string; themeId: string; mode: string; score: number; correct: number; total: number; xp: number; finishedAt: string }>;
}

export async function getPlayerOverview(userId: string): Promise<PlayerOverview> {
  const db = getAdminClient();
  const [stats, themes, history, avg] = await Promise.all([
    db.from("user_statistics").select("*").eq("user_id", userId).maybeSingle(),
    db.from("user_theme_statistics").select("*").eq("user_id", userId).order("best_score", { ascending: false }),
    db.from("match_players")
      .select("match_id, theme_id, mode, score, correct_count, question_count, xp_earned, finished_at")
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
      survivalBest: s?.survival_best ?? 0,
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
      mode: h.mode,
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
    // "*" so the page still works before the phase 3 migration adds the survival columns.
    .select("*")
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
    survivalBest: data?.survival_best ?? 0,
  };
}

export const HISTORY_PAGE_SIZE = 25;

export interface HistoryPage {
  rows: Array<{
    matchId: string;
    themeId: string;
    mode: string;
    score: number;
    correct: number;
    total: number;
    xp: number;
    averageResponseTime: number | null;
    finishedAt: string;
  }>;
  total: number;
  page: number;
  pageCount: number;
}

/** Finished games of one account, newest first, as recorded by the server. */
export async function getMatchHistory(userId: string, opts: { page: number; mode: "solo" | "survival" | null }): Promise<HistoryPage> {
  const page = Math.max(1, Math.floor(opts.page));
  const from = (page - 1) * HISTORY_PAGE_SIZE;
  let query = getAdminClient()
    .from("match_players")
    .select("match_id, theme_id, mode, score, correct_count, question_count, xp_earned, average_response_time, finished_at", { count: "exact" })
    .eq("user_id", userId)
    .order("finished_at", { ascending: false })
    .range(from, from + HISTORY_PAGE_SIZE - 1);
  if (opts.mode) query = query.eq("mode", opts.mode);
  const { data, error, count } = await query;
  if (error) throw new Error(`match_players: ${error.message}`);
  const total = count ?? 0;
  return {
    rows: (data ?? []).map((h) => ({
      matchId: h.match_id,
      themeId: h.theme_id,
      mode: h.mode,
      score: h.score,
      correct: h.correct_count,
      total: h.question_count,
      xp: h.xp_earned,
      averageResponseTime: h.average_response_time === null ? null : Number(h.average_response_time),
      finishedAt: h.finished_at,
    })),
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE)),
  };
}
