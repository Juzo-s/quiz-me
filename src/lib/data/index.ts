import { cacheLife, cacheTag } from "next/cache";
import type { Category, Difficulty, Question, QuizTheme } from "@/lib/types";
import { DEMO_CATEGORIES, DEMO_THEMES } from "@/data/demo/catalog";
import { DEMO_QUESTIONS } from "@/data/demo/questions";
import { DEMO_PLAYERS } from "@/data/demo/players";
import { isDatabaseEnabled } from "@/lib/supabase/config";
import { mapCategory, mapTheme, type CategoryRow, type ThemeRow } from "./rows";

/**
 * Content repository: the only place pages read categories and themes from.
 *
 * With Supabase configured it reads the database (published content only,
 * through the public key and RLS); otherwise it serves the demo seed. Results
 * are cached and tagged `content`, so the back-office can refresh them later.
 */

export const CONTENT_TAG = "content";

export interface ThemeSummary extends QuizTheme {
  category: Category;
  questionCount: number;
  difficultyCounts: Record<Difficulty, number>;
}

interface Catalog {
  source: "database" | "demo";
  categories: Category[];
  themes: ThemeSummary[];
}

const emptyCounts = (): Record<Difficulty, number> => ({ easy: 0, medium: 0, hard: 0, expert: 0 });

function buildCatalog(
  source: Catalog["source"],
  categories: Category[],
  themes: QuizTheme[],
  counts: Array<{ themeId: string; difficulty: Difficulty; count: number }>,
): Catalog {
  const byTheme = new Map<string, Record<Difficulty, number>>();
  for (const c of counts) {
    const rec = byTheme.get(c.themeId) ?? emptyCounts();
    rec[c.difficulty] += c.count;
    byTheme.set(c.themeId, rec);
  }
  const catById = new Map(categories.map((c) => [c.id, c]));
  const summaries: ThemeSummary[] = [];
  for (const t of themes) {
    const category = catById.get(t.categoryId);
    if (t.status !== "published" || !category) continue;
    const difficultyCounts = byTheme.get(t.id) ?? emptyCounts();
    const questionCount = Object.values(difficultyCounts).reduce((a, b) => a + b, 0);
    summaries.push({ ...t, category, questionCount, difficultyCounts });
  }
  return {
    source,
    categories: categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    themes: summaries,
  };
}

function demoCatalog(): Catalog {
  const counts = DEMO_QUESTIONS.filter((q) => q.status === "published").map((q) => ({
    themeId: q.themeId,
    difficulty: q.difficulty,
    count: 1,
  }));
  return buildCatalog("demo", DEMO_CATEGORIES, DEMO_THEMES, counts);
}

async function databaseCatalog(): Promise<Catalog> {
  const { getPublicClient } = await import("@/lib/supabase/server");
  const db = getPublicClient();
  const [cats, themes, counts] = await Promise.all([
    db.from("categories").select("id, slug, name, description, icon, sort_order, is_active").eq("is_active", true),
    db.from("quiz_themes")
      .select("id, slug, category_id, name, short_description, description, visual, status, is_featured, popularity, mode_solo, mode_duel, mode_survival, created_at")
      .eq("status", "published"),
    db.rpc("theme_question_counts"),
  ]);
  const error = cats.error ?? themes.error ?? counts.error;
  if (error) throw new Error(`Lecture du catalogue impossible : ${error.message}`);
  return buildCatalog(
    "database",
    (cats.data as CategoryRow[]).map(mapCategory),
    (themes.data as ThemeRow[]).map(mapTheme),
    (counts.data as Array<{ theme_id: string; difficulty: Difficulty; question_count: number }>).map((r) => ({
      themeId: r.theme_id,
      difficulty: r.difficulty,
      count: Number(r.question_count),
    })),
  );
}

async function loadCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CONTENT_TAG);
  cacheLife("minutes");
  return isDatabaseEnabled() ? databaseCatalog() : demoCatalog();
}

export async function isDemoContent(): Promise<boolean> {
  return (await loadCatalog()).source === "demo";
}

export async function listCategories(): Promise<Category[]> {
  return (await loadCatalog()).categories;
}

export async function listThemes(): Promise<ThemeSummary[]> {
  return (await loadCatalog()).themes;
}

export async function getThemeBySlug(slug: string): Promise<ThemeSummary | undefined> {
  return (await loadCatalog()).themes.find((t) => t.slug === slug);
}

export async function getThemeById(id: string): Promise<ThemeSummary | undefined> {
  return (await loadCatalog()).themes.find((t) => t.id === id);
}

export async function countThemesByCategory(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const t of (await loadCatalog()).themes) out[t.categoryId] = (out[t.categoryId] ?? 0) + 1;
  return out;
}

/** Server only: contains correct answers. Never cached, never sent to the browser. */
export async function getQuestionBank(themeId: string): Promise<Question[]> {
  if (!isDatabaseEnabled()) {
    return DEMO_QUESTIONS.filter((q) => q.themeId === themeId && q.status === "published");
  }
  const { loadQuestionBank } = await import("./questions.server");
  return loadQuestionBank(themeId);
}

/** Server only: published questions of a theme by id (contains correct answers). */
export async function getQuestionsByIds(themeId: string, ids: string[]): Promise<Question[]> {
  if (!isDatabaseEnabled()) {
    const wanted = new Set(ids);
    return DEMO_QUESTIONS.filter((q) => q.themeId === themeId && q.status === "published" && wanted.has(q.id));
  }
  const { loadQuestionsByIds } = await import("./questions.server");
  return loadQuestionsByIds(themeId, ids);
}

/** Fictional players for layout previews. Always labelled as such in the UI. */
export function listDemoPlayers() {
  return DEMO_PLAYERS;
}
