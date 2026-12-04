import type { Category, ContentStatus, Difficulty, Question, QuizTheme, ThemeVisual } from "@/lib/types";

/** Database row shapes (snake_case) and their mapping to domain types. Pure, unit-tested. */

export interface CategoryRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
}

export interface ThemeRow {
  id: string;
  slug: string;
  category_id: string;
  name: string;
  short_description: string;
  description: string;
  visual: ThemeVisual;
  status: ContentStatus;
  is_featured: boolean;
  popularity: number;
  mode_solo: boolean;
  mode_duel: boolean;
  mode_survival: boolean;
  created_at: string;
}

export interface QuestionRow {
  id: string;
  theme_id: string;
  subcategory: string | null;
  prompt: string;
  difficulty: Difficulty;
  image_url: string | null;
  explanation: string | null;
  source: string;
  locale: "fr" | "en";
  status: ContentStatus;
  version: number;
  created_at: string;
  updated_at: string;
  question_options: Array<{ id: string; position: number; text: string; is_correct: boolean }>;
}

export const mapCategory = (r: CategoryRow): Category => ({
  id: r.id,
  slug: r.slug,
  name: r.name,
  description: r.description,
  icon: r.icon,
  sortOrder: r.sort_order,
  isActive: r.is_active,
});

export const mapTheme = (r: ThemeRow): QuizTheme => ({
  id: r.id,
  slug: r.slug,
  categoryId: r.category_id,
  name: r.name,
  shortDescription: r.short_description,
  description: r.description,
  visual: r.visual,
  status: r.status,
  isFeatured: r.is_featured,
  popularity: r.popularity,
  createdAt: r.created_at.slice(0, 10),
  modes: { solo: r.mode_solo, duel: r.mode_duel, survival: r.mode_survival },
});

/** Returns null for a malformed question (not exactly 4 options with 1 correct) so it is never served. */
export function mapQuestion(r: QuestionRow): Question | null {
  const opts = [...r.question_options].sort((a, b) => a.position - b.position);
  const correct = opts.filter((o) => o.is_correct);
  if (opts.length !== 4 || correct.length !== 1) return null;
  return {
    id: r.id,
    themeId: r.theme_id,
    subcategory: r.subcategory ?? undefined,
    prompt: r.prompt,
    options: opts.map((o) => ({ id: o.id, text: o.text })) as Question["options"],
    correctOptionId: correct[0].id,
    difficulty: r.difficulty,
    imageUrl: r.image_url ?? undefined,
    explanation: r.explanation ?? undefined,
    source: r.source,
    locale: r.locale,
    status: r.status,
    version: r.version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}
