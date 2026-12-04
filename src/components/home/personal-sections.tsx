"use client";

import Link from "next/link";
import { History, Heart } from "lucide-react";
import { CardRail, QuizCard, Section, type QuizCardTheme } from "@/components/quiz/quiz-card";
import { Skeleton } from "@/components/ui/skeleton";
import { recentThemeIds, useHydrated, useLocalPlayer } from "@/lib/player/local-store";

type T = QuizCardTheme & { categoryId: string; isFeatured: boolean; popularity: number };

function RailSkeleton() {
  return (
    <CardRail>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-border">
          <Skeleton className="aspect-[16/10] rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </CardRail>
  );
}

function InlineEmpty({ icon: Icon, children }: { icon: typeof History; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-dashed border-border px-4 py-4 text-[13px] text-muted">
      <Icon className="size-4 shrink-0 text-subtle" />
      <span>{children}</span>
    </div>
  );
}

export function RecentSection({ themes }: { themes: T[] }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  const recent = recentThemeIds(state)
    .map((id) => themes.find((t) => t.id === id))
    .filter((t): t is T => Boolean(t));

  return (
    <Section title="Reprendre" description="Tes derniers thèmes joués">
      {!hydrated ? (
        <RailSkeleton />
      ) : recent.length ? (
        <CardRail>{recent.slice(0, 5).map((t) => <QuizCard key={t.id} theme={t} />)}</CardRail>
      ) : (
        <InlineEmpty icon={History}>
          Tu n&apos;as pas encore joué. Choisis un thème ci-dessous : ta progression apparaîtra ici.
        </InlineEmpty>
      )}
    </Section>
  );
}

export function FavoritesSection({ themes }: { themes: T[] }) {
  const hydrated = useHydrated();
  const { favorites } = useLocalPlayer();
  const favs = favorites.map((s) => themes.find((t) => t.slug === s)).filter((t): t is T => Boolean(t));

  return (
    <Section
      title="Mes thèmes favoris"
      action={favs.length > 5 ? <Link href="/explore?favorites=1" className="text-[13px] text-muted hover:text-fg">Voir tout</Link> : undefined}
    >
      {!hydrated ? (
        <RailSkeleton />
      ) : favs.length ? (
        <CardRail>{favs.slice(0, 5).map((t) => <QuizCard key={t.id} theme={t} />)}</CardRail>
      ) : (
        <InlineEmpty icon={Heart}>Ajoute un thème en favori avec le cœur sur sa carte pour le retrouver ici.</InlineEmpty>
      )}
    </Section>
  );
}

/**
 * Simple recommendation: themes from the categories the player plays most,
 * not yet played; falls back to featured themes.
 */
export function RecommendedSection({ themes }: { themes: T[] }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  const played = new Set(state.history.map((g) => g.themeId));
  const catScore = new Map<string, number>();
  for (const g of state.history) {
    const cat = themes.find((t) => t.id === g.themeId)?.categoryId;
    if (cat) catScore.set(cat, (catScore.get(cat) ?? 0) + 1);
  }
  const ranked = themes
    .filter((t) => !played.has(t.id))
    .sort((a, b) => (catScore.get(b.categoryId) ?? 0) - (catScore.get(a.categoryId) ?? 0) || Number(b.isFeatured) - Number(a.isFeatured) || b.popularity - a.popularity);

  return (
    <Section
      title="Recommandés pour toi"
      description={played.size ? "D'après les catégories que tu joues le plus" : "Une sélection pour bien commencer"}
    >
      {!hydrated ? <RailSkeleton /> : <CardRail>{ranked.slice(0, 5).map((t) => <QuizCard key={t.id} theme={t} />)}</CardRail>}
    </Section>
  );
}
