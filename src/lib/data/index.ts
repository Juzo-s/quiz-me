import type { Category, Difficulty, Question, QuizTheme } from "@/lib/types";
import { DEMO_CATEGORIES, DEMO_THEMES } from "@/data/demo/catalog";
import { DEMO_QUESTIONS } from "@/data/demo/questions";
import { DEMO_PLAYERS } from "@/data/demo/players";

/**
 * Content repository.
 *
 * Phase 1 reads the demo seed in memory. Phase 2 replaces this module's
 * implementation with Supabase queries; callers keep the same API, so pages
 * never depend on where categories and themes come from.
 */

export const IS_DEMO_DATA = true;

export interface ThemeSummary extends QuizTheme {
  category: Category;
  questionCount: number;
  difficultyCounts: Record<Difficulty, number>;
}

const published = DEMO_THEMES.filter((t) => t.status === "published");

function summarize(theme: QuizTheme): ThemeSummary {
  const qs = DEMO_QUESTIONS.filter((q) => q.themeId === theme.id && q.status === "published");
  const difficultyCounts = { easy: 0, medium: 0, hard: 0, expert: 0 };
  for (const q of qs) difficultyCounts[q.difficulty]++;
  return {
    ...theme,
    category: DEMO_CATEGORIES.find((c) => c.id === theme.categoryId)!,
    questionCount: qs.length,
    difficultyCounts,
  };
}

export function listCategories(): Category[] {
  return DEMO_CATEGORIES.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listThemes(): ThemeSummary[] {
  return published.map(summarize);
}

export function getThemeBySlug(slug: string): ThemeSummary | undefined {
  const t = published.find((x) => x.slug === slug);
  return t && summarize(t);
}

export function getThemeById(id: string): ThemeSummary | undefined {
  const t = published.find((x) => x.id === id);
  return t && summarize(t);
}

export function countThemesByCategory(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of published) out[t.categoryId] = (out[t.categoryId] ?? 0) + 1;
  return out;
}

/** Server-only in practice: contains correct answers. */
export function getQuestionBank(themeId: string): Question[] {
  return DEMO_QUESTIONS.filter((q) => q.themeId === themeId && q.status === "published");
}

export function listDemoPlayers() {
  return DEMO_PLAYERS;
}
