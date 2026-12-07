import Link from "next/link";
import { Gamepad2, Heart, Trophy } from "lucide-react";
import { RankEmblem } from "@/components/quiz/rank-emblem";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress";
import type { LevelProgress } from "@/lib/progression/config";
import type { ThemeVisual } from "@/lib/types";
import { formatNumber, formatRelativeDate } from "@/lib/utils";

/** Presentational profile, shared by the guest (local data) and account (database) profiles. */

export interface ThemeRef {
  id: string;
  slug: string;
  name: string;
  visual: ThemeVisual;
}

export interface ProfileViewProps {
  name: string;
  avatarHue?: number;
  /** Profile photo URL. */
  avatarSrc?: string | null;
  /** Profile photo editor (own account only). */
  photoSlot?: React.ReactNode;
  /** Equipped profile frame. */
  frameSrc?: string | null;
  /** Equipped title, shown under the name. */
  title?: string;
  /** Frames and titles (own account only). */
  cosmeticsSlot?: React.ReactNode;
  badge: string;
  subtitle: string;
  level: LevelProgress;
  stats: [string, string][];
  records: Array<{ theme: ThemeRef; games: number; bestScore: number }>;
  history: Array<{ id: string; theme?: ThemeRef; mode?: string; correct: number; total: number; score: number; playedAt: string }>;
  /** Link to the full history (accounts only). */
  historyHref?: string;
  favorites: ThemeRef[];
  /** Replaces the favourites list (e.g. a client component reading device storage). */
  favoritesSlot?: React.ReactNode;
  /** Note under the header card (where the data lives, account call-to-action). */
  footer: React.ReactNode;
}

export function ProfileView({ name, avatarHue, avatarSrc, photoSlot, frameSrc, title, cosmeticsSlot, badge, subtitle, level, stats, records, history, historyHref, favorites, favoritesSlot, footer }: ProfileViewProps) {
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="relative h-28 bg-surface-hover md:h-36">
          <svg className="absolute inset-0 size-full text-border" aria-hidden="true">
            <defs>
              <pattern id="banner-dots" width="14" height="14" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="currentColor" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#banner-dots)" />
          </svg>
        </div>
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end">
          <Avatar name={name} hue={avatarHue} size="xl" src={avatarSrc} frameSrc={frameSrc} className={frameSrc ? "relative -mt-10" : "relative -mt-10 ring-4 ring-surface"} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">{name}</h1>
              <Badge variant="outline">{badge}</Badge>
            </div>
            {title && <p className="mt-0.5 text-[13px] font-medium text-legendary">{title}</p>}
            <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p>
          </div>
          <div className="w-full sm:w-56">
            <div className="flex items-baseline justify-between text-xs text-muted">
              <span>
                Niveau <span className="text-base font-semibold text-fg">{level.level}</span>
              </span>
              <span className="tabular-nums">
                {formatNumber(level.xpIntoLevel)} / {formatNumber(level.xpForLevel)} XP
              </span>
            </div>
            <ProgressBar value={level.ratio} className="mt-1.5" label="Progression du niveau global" />
          </div>
        </div>
        <div className="border-t border-border px-5 py-2.5 text-xs text-muted">{footer}</div>
      </div>

      <section aria-labelledby="stats" className="space-y-3">
        <h2 id="stats" className="text-base font-semibold">Statistiques</h2>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="bg-surface px-4 py-3">
              <dt className="text-xs text-muted">{k}</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {photoSlot}

      {cosmeticsSlot}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="records" className="space-y-3">
          <h2 id="records" className="text-base font-semibold">Records par thème</h2>
          {records.length ? (
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
              {records.map(({ theme, games, bestScore }) => (
                <li key={theme.id}>
                  <Link href={`/quiz/${theme.slug}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-surface-hover">
                    <ThemeCover visual={theme.visual} name={theme.name} size="tile" className="size-9 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{theme.name}</p>
                      <p className="text-xs text-muted">{games} partie{games > 1 ? "s" : ""}</p>
                    </div>
                    <RankEmblem rank={null} className="size-5" />
                    <p className="w-16 text-right text-sm font-semibold tabular-nums">{formatNumber(bestScore)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={Trophy}
              title="Aucun record pour l'instant"
              description="Termine une partie solo pour inscrire ton premier record."
              action={<Button asChild size="sm"><Link href="/explore">Choisir un thème</Link></Button>}
            />
          )}
        </section>

        <section aria-labelledby="history" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="history" className="text-base font-semibold">Dernières parties</h2>
            {historyHref && history.length > 0 && (
              <Link href={historyHref} className="text-[13px] text-muted hover:text-fg">Tout l&apos;historique</Link>
            )}
          </div>
          {history.length ? (
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
              {history.slice(0, 8).map((h) => {
                const t = h.theme;
                return (
                  <li key={h.id} className="flex items-center gap-3 px-3 py-2.5">
                    <Gamepad2 className="size-4 text-subtle" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{t?.name ?? "Thème retiré"} · {h.mode === "survival" ? "Survie" : "Solo"}</p>
                      <p className="text-xs text-muted">
                        {h.correct}/{h.total} bonnes réponses · {formatRelativeDate(h.playedAt)}
                      </p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums">{formatNumber(h.score)}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState icon={Gamepad2} title="Aucune partie jouée" description="Ton historique apparaîtra ici." />
          )}
        </section>
      </div>

      <section aria-labelledby="favs" className="space-y-3">
        <h2 id="favs" className="text-base font-semibold">Quiz favoris</h2>
        {favoritesSlot ?? (favorites.length ? (
          <div className="flex flex-wrap gap-2">
            {favorites.map((t) => (
              <Link key={t.id} href={`/quiz/${t.slug}`} className="flex items-center gap-2 rounded-md border border-border bg-surface py-1 pl-1 pr-3 text-sm hover:bg-surface-hover">
                <ThemeCover visual={t.visual} name={t.name} size="tile" className="size-7 rounded" />
                {t.name}
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState icon={Heart} title="Aucun favori" description="Ajoute des thèmes en favori pour les afficher sur ton profil." />
        ))}
      </section>
    </div>
  );
}
