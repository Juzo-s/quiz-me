/**
 * Domain types shared by the server and the client.
 * They mirror the future PostgreSQL schema (see docs/DATABASE.md) so the demo
 * repository can be swapped for Supabase without touching the UI.
 */

export type Locale = "fr" | "en";

export type Difficulty = "easy" | "medium" | "hard" | "expert";

export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard", "expert"] as const;

export type ContentStatus = "draft" | "published" | "archived";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Lucide icon name, resolved by the UI icon registry. */
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface ThemeVisual {
  /** Hue (0-360) used to derive the cover colours. */
  hue: number;
  /** Lucide icon name for the cover glyph. */
  icon: string;
  /** Pattern drawn on the cover. */
  pattern: "grid" | "dots" | "diagonal" | "rings" | "waves" | "hex";
  /** Optional cover picture (path under /public, e.g. "/covers/football.webp"). Replaces the generated art. */
  imageUrl?: string;
  /** CSS object-position for the cover picture in wide crops (default "50% 50%"). */
  imagePosition?: string;
}

export interface QuizTheme {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  shortDescription: string;
  description: string;
  visual: ThemeVisual;
  status: ContentStatus;
  isFeatured: boolean;
  /** Demo-only popularity index used for sorting until real play counts exist. */
  popularity: number;
  createdAt: string;
  modes: { solo: boolean; duel: boolean; survival: boolean };
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  themeId: string;
  subcategory?: string;
  prompt: string;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: string;
  difficulty: Difficulty;
  imageUrl?: string;
  explanation?: string;
  source: string;
  locale: Locale;
  status: ContentStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** A question as it may be sent to the browser: never contains the answer. */
export interface PublicQuestion {
  index: number;
  /** Show the prompt alone for this long; answers open afterwards. */
  readingDelayMs: number;
  prompt: string;
  difficulty: Difficulty;
  imageUrl?: string;
  options: QuestionOption[];
  /** Survival: lives left when the question is served. */
  lives?: number;
}

export interface DemoPlayer {
  id: string;
  username: string;
  countryCode: string;
  title: string;
  level: number;
  /** Always true: demo players are fictional and must be labelled as such. */
  isFictional: true;
}
