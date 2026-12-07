import "server-only";
import { revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/data";
import { getAdminClient } from "@/lib/supabase/server";
import type { ContentStatus, Difficulty } from "@/lib/types";
import { mayDo } from "./permissions";
import { normalizeText, QUESTION_RULES, validateDraft, validateImport, type ImportReport, type QuestionDraft } from "./questions";
import { AdminError, type Staff } from "./service.server";

/**
 * Question back-office (content managers and admins). Reads and writes use the
 * server key; every write re-checks the role, validates again and is logged in
 * `admin_actions`. Correct answers never leave the back-office.
 */

const db = () => getAdminClient();

function requireContent(staff: Staff) {
  if (!mayDo(staff.roles, "manage_questions")) throw new AdminError("Accès refusé.");
}

async function log(staff: Staff, action: string, details: Record<string, unknown>) {
  const { error } = await db().from("admin_actions").insert({ admin_id: staff.id, target_id: null, action, details });
  if (error) throw new Error(`admin_actions: ${error.message}`);
}

/** Refreshes the cached catalogue (question counts per theme). */
function refreshContent() {
  revalidateTag(CONTENT_TAG, "max");
}

export interface AdminTheme {
  id: string;
  name: string;
  slug: string;
  status: ContentStatus;
}

/** Every theme, published or not. */
export async function listAdminThemes(): Promise<AdminTheme[]> {
  const { data, error } = await db().from("quiz_themes").select("id, name, slug, status").order("name");
  if (error) throw new Error(`quiz_themes: ${error.message}`);
  return data as AdminTheme[];
}

export interface QuestionFilters {
  themeId: string;
  status: ContentStatus | null;
  difficulty: Difficulty | null;
  search: string;
  page: number;
}

export interface QuestionListRow {
  id: string;
  prompt: string;
  difficulty: Difficulty;
  status: ContentStatus;
  version: number;
  updatedAt: string;
  correct: string | null;
}

export async function listQuestions(f: QuestionFilters): Promise<{ rows: QuestionListRow[]; total: number; counts: Record<ContentStatus, number> }> {
  const size = QUESTION_RULES.pageSize;
  const from = (Math.max(1, f.page) - 1) * size;
  let query = db()
    .from("questions")
    .select("id, prompt, difficulty, status, version, updated_at, question_options (text, is_correct)", { count: "exact" })
    .eq("theme_id", f.themeId)
    .order("updated_at", { ascending: false })
    .range(from, from + size - 1);
  if (f.status) query = query.eq("status", f.status);
  if (f.difficulty) query = query.eq("difficulty", f.difficulty);
  const search = f.search.trim().replace(/[%_,()]/g, " ").slice(0, 80);
  if (search) query = query.ilike("prompt", `%${search}%`);

  const counts = Promise.all(
    (["draft", "published", "archived"] as const).map(async (status) => {
      const { count, error } = await db().from("questions").select("id", { count: "exact", head: true }).eq("theme_id", f.themeId).eq("status", status);
      if (error) throw new Error(`questions.count: ${error.message}`);
      return [status, count ?? 0] as const;
    }),
  );
  const [{ data, error, count }, statusCounts] = await Promise.all([query, counts]);
  if (error) throw new Error(`questions: ${error.message}`);
  return {
    rows: (data ?? []).map((r) => ({
      id: r.id,
      prompt: r.prompt,
      difficulty: r.difficulty,
      status: r.status,
      version: r.version,
      updatedAt: r.updated_at,
      correct: (r.question_options as Array<{ text: string; is_correct: boolean }>).find((o) => o.is_correct)?.text ?? null,
    })),
    total: count ?? 0,
    counts: Object.fromEntries(statusCounts) as Record<ContentStatus, number>,
  };
}

/** One question as a form draft, or null. */
export async function getQuestion(id: string): Promise<(QuestionDraft & { version: number }) | null> {
  const { data, error } = await db()
    .from("questions")
    .select("id, theme_id, prompt, difficulty, explanation, source, subcategory, status, version, question_options (position, text, is_correct)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`questions: ${error.message}`);
  if (!data) return null;
  const opts = [...(data.question_options as Array<{ position: number; text: string; is_correct: boolean }>)].sort((a, b) => a.position - b.position);
  const options = [0, 1, 2, 3].map((i) => opts[i]?.text ?? "") as QuestionDraft["options"];
  return {
    id: data.id,
    themeId: data.theme_id,
    prompt: data.prompt,
    options,
    correctIndex: Math.max(0, opts.findIndex((o) => o.is_correct)),
    difficulty: data.difficulty,
    explanation: data.explanation ?? "",
    source: data.source,
    subcategory: data.subcategory ?? "",
    status: data.status,
    version: data.version,
  };
}

/** Normalised prompts of a theme's questions (duplicate check), without `exceptId`. */
async function existingPrompts(themeId: string, exceptId?: string): Promise<Set<string>> {
  const out = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from("questions").select("id, prompt").eq("theme_id", themeId).range(from, from + 999);
    if (error) throw new Error(`questions: ${error.message}`);
    for (const r of data ?? []) if (r.id !== exceptId) out.add(normalizeText(r.prompt));
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function themeExists(themeId: string): Promise<boolean> {
  const { data, error } = await db().from("quiz_themes").select("id").eq("id", themeId).maybeSingle();
  if (error) throw new Error(`quiz_themes: ${error.message}`);
  return Boolean(data);
}

async function saveMany(drafts: QuestionDraft[]): Promise<string[]> {
  const { data, error } = await db().rpc("admin_save_questions", {
    p_questions: drafts.map((d) => ({
      id: d.id ?? null,
      themeId: d.themeId,
      prompt: d.prompt,
      difficulty: d.difficulty,
      options: d.options,
      correctIndex: d.correctIndex,
      explanation: d.explanation,
      source: d.source,
      subcategory: d.subcategory,
      status: d.status,
    })),
  });
  if (error) throw new Error(`admin_save_questions: ${error.message}`);
  return (data ?? []) as string[];
}

/** Creates or updates one question. Returns its id. */
export async function saveQuestion(staff: Staff, input: Parameters<typeof validateDraft>[0]): Promise<string> {
  requireContent(staff);
  const { draft, errors } = validateDraft(input);
  if (!draft) throw new AdminError(errors.join(" "));
  if (!(await themeExists(draft.themeId))) throw new AdminError("Thème introuvable.");
  if (draft.id) {
    const { data } = await db().from("questions").select("id").eq("id", draft.id).maybeSingle();
    if (!data) throw new AdminError("Question introuvable.");
  }
  if ((await existingPrompts(draft.themeId, draft.id)).has(normalizeText(draft.prompt))) {
    throw new AdminError("Cette question existe déjà dans le thème.");
  }
  const [id] = await saveMany([draft]);
  await log(staff, draft.id ? "question_update" : "question_create", { question: id, theme: draft.themeId, prompt: draft.prompt.slice(0, 80) });
  refreshContent();
  return id;
}

/** Publishes, sets to draft or deactivates questions (never deletes: played games keep their snapshot). */
export async function setQuestionsStatus(staff: Staff, ids: string[], status: ContentStatus): Promise<number> {
  requireContent(staff);
  if (ids.length === 0) return 0;
  const { data, error } = await db().from("questions").update({ status }).in("id", ids.slice(0, 500)).select("id, theme_id");
  if (error) throw new Error(`questions.update: ${error.message}`);
  await log(staff, "question_status", { status, count: data.length, theme: data[0]?.theme_id ?? null });
  refreshContent();
  return data.length;
}

/** Publishes every draft of a theme. */
export async function publishDrafts(staff: Staff, themeId: string): Promise<number> {
  requireContent(staff);
  const { data, error } = await db().from("questions").update({ status: "published" }).eq("theme_id", themeId).eq("status", "draft").select("id");
  if (error) throw new Error(`questions.update: ${error.message}`);
  await log(staff, "question_status", { status: "published", count: data.length, theme: themeId });
  refreshContent();
  return data.length;
}

/**
 * Checks an import and, unless `dryRun`, saves the valid rows (in chunks, each
 * chunk all or nothing). Invalid rows and duplicates are reported, not saved.
 */
export async function importQuestions(
  staff: Staff,
  params: { themeId: string; text: string; status: ContentStatus; dryRun: boolean },
): Promise<ImportReport & { saved: number }> {
  requireContent(staff);
  if (!(await themeExists(params.themeId))) throw new AdminError("Thème introuvable.");
  const report = validateImport(params.text, {
    themeId: params.themeId,
    status: params.status,
    existingPrompts: await existingPrompts(params.themeId),
  });
  if (params.dryRun || report.fileError || report.valid.length === 0) return { ...report, saved: 0 };
  let saved = 0;
  for (let i = 0; i < report.valid.length; i += 100) {
    saved += (await saveMany(report.valid.slice(i, i + 100))).length;
  }
  await log(staff, "question_import", { theme: params.themeId, count: saved, rejected: report.errors.length, format: report.format });
  refreshContent();
  return { ...report, saved };
}
