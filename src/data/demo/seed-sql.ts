import { DEMO_CATEGORIES, DEMO_THEMES } from "./catalog";
import { DEMO_QUESTIONS } from "./questions";

/**
 * Builds `supabase/seed.sql` from the demo catalogue so the TypeScript files stay
 * the single source of truth. Regenerate with `npm run db:seed:generate`.
 * Upserts by id: running the seed twice is harmless.
 */

const lit = (v: string | number | boolean | null | undefined): string => {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
};

const row = (values: Array<string | number | boolean | null | undefined>) => `  (${values.map(lit).join(", ")})`;

export function buildSeedSql(): string {
  const out: string[] = [
    "-- GENERATED FILE — do not edit. Source: src/data/demo/*. Regenerate: npm run db:seed:generate",
    "-- Demo content for Quiz Me (12 themes). Safe to run several times.",
    "begin;",
    "",
  ];

  out.push(
    "insert into public.categories (id, slug, name, description, icon, sort_order, is_active) values",
    DEMO_CATEGORIES.map((c) => row([c.id, c.slug, c.name, c.description, c.icon, c.sortOrder, c.isActive])).join(",\n"),
    "on conflict (id) do update set slug = excluded.slug, name = excluded.name, description = excluded.description,",
    "  icon = excluded.icon, sort_order = excluded.sort_order, is_active = excluded.is_active;",
    "",
  );

  out.push(
    "insert into public.quiz_themes (id, slug, category_id, name, short_description, description, visual, status, is_featured, popularity, mode_solo, mode_duel, mode_survival, created_at) values",
    DEMO_THEMES.map((t) =>
      row([
        t.id, t.slug, t.categoryId, t.name, t.shortDescription, t.description, JSON.stringify(t.visual),
        t.status, t.isFeatured, t.popularity, t.modes.solo, t.modes.duel, t.modes.survival, t.createdAt,
      ]),
    ).join(",\n"),
    "on conflict (id) do update set slug = excluded.slug, category_id = excluded.category_id, name = excluded.name,",
    "  short_description = excluded.short_description, description = excluded.description, visual = excluded.visual,",
    "  status = excluded.status, is_featured = excluded.is_featured, popularity = excluded.popularity,",
    "  mode_solo = excluded.mode_solo, mode_duel = excluded.mode_duel, mode_survival = excluded.mode_survival;",
    "",
  );

  out.push(
    "insert into public.questions (id, theme_id, subcategory, prompt, difficulty, image_url, explanation, source, locale, status, version, created_at) values",
    DEMO_QUESTIONS.map((q) =>
      row([
        q.id, q.themeId, q.subcategory, q.prompt, q.difficulty, q.imageUrl, q.explanation,
        q.source, q.locale, q.status, q.version, q.createdAt,
      ]),
    ).join(",\n"),
    "on conflict (id) do update set theme_id = excluded.theme_id, subcategory = excluded.subcategory, prompt = excluded.prompt,",
    "  difficulty = excluded.difficulty, image_url = excluded.image_url, explanation = excluded.explanation,",
    "  source = excluded.source, locale = excluded.locale, status = excluded.status, version = excluded.version;",
    "",
    // Options are replaced wholesale so the "one correct option" index never sees two at once.
    `delete from public.question_options where question_id in (${DEMO_QUESTIONS.map((q) => lit(q.id)).join(", ")});`,
    "insert into public.question_options (id, question_id, position, text, is_correct) values",
    DEMO_QUESTIONS.flatMap((q) =>
      q.options.map((o, i) => row([o.id, q.id, i, o.text, o.id === q.correctOptionId])),
    ).join(",\n") + ";",
    "",
    "commit;",
    "",
  );

  return out.join("\n");
}
