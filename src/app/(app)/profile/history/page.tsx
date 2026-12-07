import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Gamepad2, Heart, LogIn, Play } from "lucide-react";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/admin/format";
import { getAccount } from "@/lib/auth/session";
import { listThemes } from "@/lib/data";
import { getMatchHistory } from "@/lib/player/overview.server";
import { cn, formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Historique des parties" };

const FILTERS = [
  { id: null, label: "Toutes" },
  { id: "solo", label: "Solo" },
  { id: "survival", label: "Survie" },
] as const;

export default function HistoryPage({ searchParams }: PageProps<"/profile/history">) {
  return (
    <div className="space-y-6">
      <Link href="/profile" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
        <ArrowLeft className="size-3.5" /> Mon profil
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">Historique des parties</h1>
      <Suspense fallback={<Skeleton className="h-[480px]" />}>
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function HistoryContent({ searchParams }: { searchParams: PageProps<"/profile/history">["searchParams"] }) {
  const account = await getAccount();
  if (account.status !== "signed_in") {
    return (
      <EmptyState
        icon={LogIn}
        title="Connecte-toi pour voir ton historique"
        description="L'historique complet est enregistré sur ton compte. En invité, tes dernières parties restent sur ton profil."
        action={<Button asChild size="sm"><Link href="/login">Se connecter</Link></Button>}
      />
    );
  }
  const sp = await searchParams;
  const mode = sp.mode === "solo" || sp.mode === "survival" ? sp.mode : null;
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const [history, themes] = await Promise.all([getMatchHistory(account.userId, { page, mode }), listThemes()]);
  const byId = new Map(themes.map((t) => [t.id, t]));
  const href = (p: { mode?: string | null; page?: number }) => {
    const q = new URLSearchParams();
    const m = p.mode === undefined ? mode : p.mode;
    if (m) q.set("mode", m);
    if (p.page && p.page > 1) q.set("page", String(p.page));
    const s = q.toString();
    return `/profile/history${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1" aria-label="Filtrer par mode">
          {FILTERS.map((f) => (
            <Link
              key={f.label}
              href={href({ mode: f.id, page: 1 })}
              aria-current={mode === f.id ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition-colors",
                mode === f.id ? "bg-primary-soft text-primary" : "text-muted hover:bg-surface-hover hover:text-fg",
              )}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <p className="text-xs text-muted">{formatNumber(history.total)} partie{history.total > 1 ? "s" : ""}</p>
      </div>

      {history.rows.length === 0 ? (
        <EmptyState
          icon={Gamepad2}
          title="Aucune partie"
          description="Les parties terminées avec ton compte apparaîtront ici."
          action={<Button asChild size="sm"><Link href="/explore"><Play /> Choisir un thème</Link></Button>}
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {history.rows.map((h) => {
            const t = byId.get(h.themeId);
            const survival = h.mode === "survival";
            return (
              <li key={h.matchId} className="flex items-center gap-3 px-3 py-2.5">
                {t ? (
                  <ThemeCover visual={t.visual} name={t.name} size="tile" className="size-9 shrink-0 rounded-md" />
                ) : (
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-hover"><Gamepad2 className="size-4 text-subtle" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm">
                    {t ? <Link href={`/quiz/${t.slug}`} className="truncate hover:underline">{t.name}</Link> : "Thème retiré"}
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted">
                      · {survival && <Heart className="size-3" />} {survival ? "Survie" : "Solo"}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    {h.correct}/{h.total} bonnes réponses
                    {h.averageResponseTime !== null && <> · {h.averageResponseTime.toFixed(1).replace(".", ",")} s en moyenne</>}
                    {" · "}{formatDateTime(h.finishedAt)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold tabular-nums">{formatNumber(h.score)}</p>
                  <p className="text-xs tabular-nums text-primary">+{h.xp} XP</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {history.pageCount > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="Pages">
          <Button asChild={history.page > 1} variant="secondary" size="sm" disabled={history.page <= 1}>
            {history.page > 1 ? <Link href={href({ page: history.page - 1 })}><ChevronLeft /> Précédente</Link> : <span><ChevronLeft /> Précédente</span>}
          </Button>
          <span className="text-xs tabular-nums text-muted">Page {history.page} / {history.pageCount}</span>
          <Button asChild={history.page < history.pageCount} variant="secondary" size="sm" disabled={history.page >= history.pageCount}>
            {history.page < history.pageCount ? <Link href={href({ page: history.page + 1 })}>Suivante <ChevronRight /></Link> : <span>Suivante <ChevronRight /></span>}
          </Button>
        </nav>
      )}
    </div>
  );
}
