import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Heart, Play, Swords, Timer, Info } from "lucide-react";
import { DynamicIcon } from "@/components/brand/icon";
import { FavoriteButton } from "@/components/quiz/favorite-button";
import { RankEmblem } from "@/components/quiz/rank-emblem";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { PersonalThemeStats } from "@/components/theme/personal-stats";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccount } from "@/lib/auth/session";
import { getThemeBySlug, listDemoPlayers, listThemes } from "@/lib/data";
import { getPlayerThemeStats } from "@/lib/player/overview.server";
import { GAME_CONFIG } from "@/lib/game/config";
import { RANKS } from "@/lib/progression/config";
import { DIFFICULTY_LABEL, formatNumber } from "@/lib/utils";

export async function generateStaticParams() {
  return (await listThemes()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/quiz/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  return { title: theme?.name ?? "Thème introuvable", description: theme?.shortDescription };
}

export default function ThemePage({ params }: PageProps<"/quiz/[slug]">) {
  // Reading `params` inside Suspense keeps one shared, instant App Shell for all themes.
  return (
    <Suspense fallback={<ThemePageSkeleton />}>
      <ThemeContent params={params} />
    </Suspense>
  );
}

function ThemePageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-44 w-full rounded-xl md:h-56" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-16" />
          <div className="grid gap-3 md:grid-cols-3">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        </div>
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}

async function ThemeContent({ params }: { params: PageProps<"/quiz/[slug]">["params"] }) {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  if (!theme) notFound();

  const solo = GAME_CONFIG.solo;
  const demoBoard = demoLeaderboard(theme.id);

  return (
    <div className="space-y-6">
      <Link href="/explore" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
        <ArrowLeft className="size-3.5" /> Explorer
      </Link>

      <div className="relative overflow-hidden rounded-xl border border-border">
        <ThemeCover visual={theme.visual} name={theme.name} size="banner" className="h-44 w-full md:h-56" />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-5 pt-16 md:p-6">
          <Link
            href={`/explore?category=${theme.category.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 hover:text-white"
          >
            <DynamicIcon name={theme.category.icon} className="size-3.5" />
            {theme.category.name}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white md:text-3xl">{theme.name}</h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <p className="max-w-2xl text-sm leading-relaxed text-muted">{theme.description}</p>
            <FavoriteButton slug={theme.slug} name={theme.name} variant="inline" className="shrink-0" />
          </div>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
            <Stat label="Questions" value={formatNumber(theme.questionCount)} />
            {(["easy", "medium", "hard"] as const).map((d) => (
              <Stat key={d} label={DIFFICULTY_LABEL[d]} value={String(theme.difficultyCounts[d])} />
            ))}
          </dl>

          <section aria-labelledby="modes" className="space-y-3">
            <h2 id="modes" className="text-base font-semibold">Modes de jeu</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <ModeCard
                icon={Play}
                title="Solo"
                text={`${solo.questionCount} questions, ${solo.timeLimitSeconds} s par question. Jusqu'à ${formatNumber(solo.questionCount * 1000)} points.`}
                action={
                  <Button asChild className="w-full">
                    <Link href={`/play/${theme.slug}`}><Play /> Jouer</Link>
                  </Button>
                }
                highlight
              />
              <ModeCard
                icon={Swords}
                title="Duel 1v1"
                text="Affronte un vrai joueur en temps réel sur les mêmes 8 questions."
                action={<Button variant="secondary" className="w-full" disabled>Disponible en phase 4</Button>}
              />
              <ModeCard
                icon={Heart}
                title="Survie"
                text={`${GAME_CONFIG.survival.lives} vies, des questions de plus en plus dures, jamais deux fois la même.`}
                action={
                  theme.modes.survival ? (
                    <Button asChild variant="secondary" className="w-full">
                      <Link href={`/play/${theme.slug}/survival`}><Heart /> Jouer</Link>
                    </Button>
                  ) : (
                    <Button variant="secondary" className="w-full" disabled>Indisponible sur ce thème</Button>
                  )
                }
              />
            </div>
          </section>

          <section aria-labelledby="board" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 id="board" className="text-base font-semibold">Classement du thème</h2>
              <Badge variant="legendary"><Info /> Joueurs fictifs — démo</Badge>
            </div>
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <caption className="sr-only">Aperçu du classement avec des joueurs fictifs</caption>
                <thead className="bg-surface-sunken text-left text-xs text-muted">
                  <tr>
                    <th className="w-12 px-3 py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Joueur</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">Rang</th>
                    <th className="px-3 py-2 text-right font-medium">MMR</th>
                  </tr>
                </thead>
                <tbody>
                  {demoBoard.map((row, i) => (
                    <tr key={row.player.id} className="border-t border-border">
                      <td className="px-3 py-2.5 tabular-nums text-muted">
                        <span className={i === 0 ? "font-semibold text-legendary" : undefined}>{i + 1}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={row.player.username} hue={(i * 47 + 200) % 360} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{row.player.username}</p>
                            <p className="truncate text-xs text-muted">{row.player.title} · {row.player.countryCode}</p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-3 py-2.5 sm:table-cell">
                        <span className="flex items-center gap-1.5 text-[13px]">
                          <RankEmblem rank={row.rank} className="size-8" /> {row.rank.name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium tabular-nums">{formatNumber(row.mmr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <Suspense fallback={<Skeleton className="h-48" />}>
            <ThemeStatsPanel themeId={theme.id} />
          </Suspense>
          <div className="rounded-lg border border-border bg-surface p-4">
            <p className="text-sm font-semibold">Rangs et récompenses</p>
            <p className="mt-1 text-xs text-muted">
              Chaque thème a son propre rang compétitif. Les meilleurs joueurs du mois gagnent un titre permanent.
            </p>
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {RANKS.map((r) => (
                <li key={r.id} className="flex flex-col items-center gap-1 text-center">
                  <RankEmblem rank={r} className="size-12" />
                  <span className="text-[10.5px] leading-tight text-muted">{r.name}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center gap-2 rounded-md bg-legendary-soft px-3 py-2 text-xs text-legendary">
              <Timer className="size-3.5 shrink-0" />
              Titre mensuel : « Champion — {theme.name} »
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

async function ThemeStatsPanel({ themeId }: { themeId: string }) {
  const account = await getAccount();
  const accountStats =
    account?.status === "signed_in" ? await getPlayerThemeStats(account.userId, themeId) : undefined;
  return <PersonalThemeStats themeId={themeId} accountStats={accountStats} />;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function ModeCard({
  icon: Icon, title, text, action, highlight,
}: { icon: typeof Play; title: string; text: string; action: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 rounded-lg border bg-surface p-4 ${highlight ? "border-primary/50" : "border-border"}`}>
      <div className="flex items-center gap-2">
        <span className={`flex size-8 items-center justify-center rounded-md ${highlight ? "bg-primary text-primary-fg" : "bg-surface-hover text-muted"}`}>
          <Icon className="size-4" />
        </span>
        <p className="font-semibold">{title}</p>
      </div>
      <p className="flex-1 text-[13px] text-muted">{text}</p>
      {action}
    </div>
  );
}

/** Deterministic fictional leaderboard for layout preview only. */
function demoLeaderboard(themeId: string) {
  let h = 0;
  for (const c of themeId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return listDemoPlayers()
    .map((player, i) => {
      const mmr = 2080 - i * 140 - ((h >> (i * 3)) % 90);
      return { player, mmr, rank: RANKS.slice().reverse().find((r) => mmr >= r.minMmr)! };
    })
    .sort((a, b) => b.mmr - a.mmr)
    .slice(0, 5);
}
