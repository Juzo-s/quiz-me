"use server";

import { revalidatePath } from "next/cache";
import { RATE_LIMITS, type RateRule } from "@/lib/security/config";
import { rateLimit } from "@/lib/security/rate-limit.server";
import type { ContentStatus } from "@/lib/types";
import type { AdminResult } from "./actions";
import { mayDo } from "./permissions";
import { parseStatus, type ImportReport } from "./questions";
import * as admin from "./service.server";

/**
 * Question back-office Server Actions. Each one re-reads the session and the
 * caller's roles, is rate limited, then calls `questions.server.ts`, which
 * validates everything again.
 */

async function staffFor(rule: RateRule): Promise<admin.Staff | string> {
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, "manage_questions")) return "Accès refusé.";
  const limit = await rateLimit(rule, `u:${staff.id}`);
  if (!limit.ok) return `Trop d'actions d'un coup. Réessaie dans ${limit.retryAfter} s.`;
  return staff;
}

function failure(err: unknown, what: string): AdminResult {
  if (err instanceof admin.AdminError) return { ok: false, message: err.message };
  console.error(`admin ${what}`, err);
  return { ok: false, message: "Erreur serveur. La migration de la phase 3 a-t-elle été lancée ?" };
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export interface QuestionInput {
  id?: string;
  themeId: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  difficulty: string;
  explanation: string;
  source: string;
  subcategory: string;
  status: string;
}

export async function saveQuestionAction(input: QuestionInput): Promise<AdminResult & { id?: string }> {
  const staff = await staffFor(RATE_LIMITS.adminWrite);
  if (typeof staff === "string") return { ok: false, message: staff };
  try {
    const { saveQuestion } = await import("./questions.server");
    const id = await saveQuestion(staff, {
      id: str(input?.id, 100) || undefined,
      themeId: str(input?.themeId, 100),
      prompt: str(input?.prompt, 1000),
      options: Array.isArray(input?.options) ? input.options.slice(0, 4).map((o) => str(o, 500)) : [],
      correctIndex: Number(input?.correctIndex),
      difficulty: str(input?.difficulty, 20),
      explanation: str(input?.explanation, 2000),
      source: str(input?.source, 1000),
      subcategory: str(input?.subcategory, 200),
      status: str(input?.status, 20),
    });
    revalidatePath("/admin/questions");
    return { ok: true, message: input?.id ? "Question enregistrée" : "Question créée", id };
  } catch (err) {
    return failure(err, "save question");
  }
}

export async function setQuestionStatusAction(ids: string[], status: string): Promise<AdminResult> {
  const staff = await staffFor(RATE_LIMITS.adminWrite);
  if (typeof staff === "string") return { ok: false, message: staff };
  const s = parseStatus(status);
  if (!s) return { ok: false, message: "Statut inconnu." };
  try {
    const { setQuestionsStatus } = await import("./questions.server");
    const list = Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 100)) : [];
    const n = await setQuestionsStatus(staff, list, s);
    revalidatePath("/admin/questions");
    return { ok: true, message: `${n} question${n > 1 ? "s" : ""} mise${n > 1 ? "s" : ""} à jour` };
  } catch (err) {
    return failure(err, "question status");
  }
}

export async function publishDraftsAction(themeId: string): Promise<AdminResult> {
  const staff = await staffFor(RATE_LIMITS.adminWrite);
  if (typeof staff === "string") return { ok: false, message: staff };
  try {
    const { publishDrafts } = await import("./questions.server");
    const n = await publishDrafts(staff, str(themeId, 100));
    revalidatePath("/admin/questions");
    return { ok: true, message: n ? `${n} brouillon${n > 1 ? "s" : ""} publié${n > 1 ? "s" : ""}` : "Aucun brouillon à publier" };
  } catch (err) {
    return failure(err, "publish drafts");
  }
}

/** `valid` is cut to a short preview; `validCount` has the full number. */
export type ImportResult = AdminResult & { report?: ImportReport & { saved: number; validCount: number } };

/** `dryRun` checks the file without saving (preview). */
export async function importQuestionsAction(themeId: string, text: string, status: ContentStatus, dryRun: boolean): Promise<ImportResult> {
  const staff = await staffFor(dryRun ? RATE_LIMITS.adminWrite : RATE_LIMITS.adminImport);
  if (typeof staff === "string") return { ok: false, message: staff };
  const s = parseStatus(status);
  if (!s || s === "archived") return { ok: false, message: "Statut d'import : brouillon ou publiée." };
  if (typeof text !== "string") return { ok: false, message: "Fichier vide." };
  try {
    const { importQuestions } = await import("./questions.server");
    const full = await importQuestions(staff, { themeId: str(themeId, 100), text, status: s, dryRun: Boolean(dryRun) });
    const report = { ...full, valid: full.valid.slice(0, 5), validCount: full.valid.length, errors: full.errors.slice(0, 200) };
    if (!dryRun) revalidatePath("/admin/questions");
    if (report.fileError) return { ok: false, message: report.fileError, report };
    const n = report.validCount;
    const r = full.errors.length;
    const message = dryRun
      ? `${n} question${n > 1 ? "s" : ""} prête${n > 1 ? "s" : ""}, ${r} refusée${r > 1 ? "s" : ""}`
      : `${report.saved} question${report.saved > 1 ? "s" : ""} importée${report.saved > 1 ? "s" : ""}`;
    return { ok: true, message, report };
  } catch (err) {
    return failure(err, "import questions");
  }
}
