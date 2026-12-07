import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Upload } from "lucide-react";
import { AccessDenied, AdminHeader, AdminUnavailable } from "@/components/admin/admin-shell";
import { PublishDraftsButton, QuestionStatusButtons, ThemePicker } from "@/components/admin/question-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/admin/format";
import { mayDo } from "@/lib/admin/permissions";
import { parseDifficulty, parseStatus, QUESTION_RULES, STATUS_LABEL, STATUSES } from "@/lib/admin/questions";
import { accountsEnabled } from "@/lib/auth/session";
import { DIFFICULTIES } from "@/lib/types";
import { cn, DIFFICULTY_LABEL, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Administration · Questions", robots: { index: false } };

const select =
  "h-9 rounded-md border border-border bg-surface-sunken px-2 text-sm text-fg focus-visible:border-primary focus-visible:outline-none";

export default function QuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <QuestionsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function QuestionsContent({ searchParams }: { searchParams: PageProps<"/admin/questions">["searchParams"] }) {
  if (!accountsEnabled()) return <AccessDenied />;
  const admin = await import("@/lib/admin/service.server");
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, "manage_questions")) return <AccessDenied />;
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");

  const qs = await import("@/lib/admin/questions.server");
  let themes;
  try {
    themes = await qs.listAdminThemes();
  } catch (err) {
    console.error("admin themes", err);
    return (<><AdminHeader active="/admin/questions" roles={staff.roles} /><AdminUnavailable /></>);
  }
  const theme = themes.find((t) => t.id === one("theme")) ?? themes[0];
  const filters = {
    themeId: theme?.id ?? "",
    status: parseStatus(one("status")),
    difficulty: parseDifficulty(one("difficulty")),
    search: one("q").slice(0, 80),
    page: Math.max(1, Number.parseInt(one("page") || "1", 10) || 1),
  };
  const list = theme ? await qs.listQuestions(filters) : { rows: [], total: 0, counts: { draft: 0, published: 0, archived: 0 } };
  const pageCount = Math.max(1, Math.ceil(list.total / QUESTION_RULES.pageSize));
  const href = (patch: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const merged = { theme: filters.themeId, status: filters.status, difficulty: filters.difficulty, q: filters.search, page: filters.page, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v !== null && v !== "" && !(k === "page" && v === 1)) p.set(k, String(v));
    return `/admin/questions?${p}`;
  };

  return (
    <>
      <AdminHeader active="/admin/questions" roles={staff.roles} />
      {!theme ? (
        <p className="text-sm text-muted">Aucun thème en base.</p>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <ThemePicker themes={themes} value={theme.id} />
            <div className="ml-auto flex flex-wrap gap-2">
              <Button asChild variant="secondary"><Link href={`/admin/questions/import?theme=${theme.id}`}><Upload /> Importer</Link></Button>
              <Button asChild><Link href={`/admin/questions/edit?theme=${theme.id}`}><Plus /> Nouvelle question</Link></Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            {STATUSES.map((s) => (
              <span key={s} className="text-muted">
                {STATUS_LABEL[s]} : <span className="font-medium tabular-nums text-fg">{formatNumber(list.counts[s])}</span>
              </span>
            ))}
            {list.counts.draft > 0 && <PublishDraftsButton themeId={theme.id} count={list.counts.draft} />}
          </div>

          <form action="/admin/questions" className="flex flex-wrap gap-2" role="search">
            <input type="hidden" name="theme" value={theme.id} />
            <Input name="q" defaultValue={filters.search} placeholder="Chercher dans les questions" aria-label="Texte" maxLength={80} className="max-w-xs" />
            <select name="status" defaultValue={filters.status ?? ""} className={select} aria-label="Statut">
              <option value="">Tous les statuts</option>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
            <select name="difficulty" defaultValue={filters.difficulty ?? ""} className={select} aria-label="Difficulté">
              <option value="">Toutes difficultés</option>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>)}
            </select>
            <Button type="submit" variant="secondary"><Search /> Filtrer</Button>
          </form>

          {list.rows.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted">Aucune question ne correspond.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {list.rows.map((r) => (
                <li key={r.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{r.prompt}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <Badge variant={r.difficulty === "expert" ? "legendary" : "neutral"}>{DIFFICULTY_LABEL[r.difficulty]}</Badge>
                      <Badge variant={r.status === "published" ? "success" : r.status === "draft" ? "outline" : "error"}>{STATUS_LABEL[r.status]}</Badge>
                      {r.correct && <span className="truncate">Réponse : {r.correct}</span>}
                      <span>v{r.version} · {formatDateTime(r.updatedAt)}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <QuestionStatusButtons id={r.id} status={r.status} />
                    <Button asChild size="sm" variant="secondary"><Link href={`/admin/questions/edit?id=${r.id}`}><Pencil /> Modifier</Link></Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {pageCount > 1 && (
            <nav className="flex items-center justify-center gap-3 text-xs text-muted" aria-label="Pages">
              <Link href={href({ page: filters.page - 1 })} aria-disabled={filters.page <= 1} className={cn("inline-flex items-center gap-1 hover:text-fg", filters.page <= 1 && "pointer-events-none opacity-40")}>
                <ChevronLeft className="size-3.5" /> Précédente
              </Link>
              <span className="tabular-nums">Page {filters.page} / {pageCount} · {formatNumber(list.total)} questions</span>
              <Link href={href({ page: filters.page + 1 })} aria-disabled={filters.page >= pageCount} className={cn("inline-flex items-center gap-1 hover:text-fg", filters.page >= pageCount && "pointer-events-none opacity-40")}>
                Suivante <ChevronRight className="size-3.5" />
              </Link>
            </nav>
          )}
        </div>
      )}
    </>
  );
}
