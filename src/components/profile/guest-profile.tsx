"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { globalStats, themeStats, useHydrated, useLocalPlayer } from "@/lib/player/local-store";
import { formatNumber } from "@/lib/utils";
import { ProfileView, type ThemeRef } from "./profile-view";

export function GuestProfile({ themes, accountsEnabled }: { themes: ThemeRef[]; accountsEnabled: boolean }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  if (!hydrated) return <Skeleton className="h-[480px]" />;

  const g = globalStats(state);
  const byId = new Map(themes.map((t) => [t.id, t]));
  const records = [...new Set(state.history.map((h) => h.themeId))]
    .map((id) => ({ theme: byId.get(id), stats: themeStats(state, id) }))
    .filter((r): r is { theme: ThemeRef; stats: ReturnType<typeof themeStats> } => Boolean(r.theme))
    .sort((a, b) => b.stats.bestScore - a.stats.bestScore)
    .map((r) => ({ theme: r.theme, games: r.stats.games, bestScore: r.stats.bestScore }));
  const favorites = state.favorites.map((s) => themes.find((t) => t.slug === s)).filter((t): t is ThemeRef => Boolean(t));

  return (
    <ProfileView
      name="Invité"
      badge="Compte local"
      subtitle="Aucun titre équipé · Pays non défini"
      level={g.level}
      stats={[
        ["Parties jouées", formatNumber(g.games)],
        ["Bonnes réponses", formatNumber(g.correct)],
        ["Précision", g.accuracy === null ? "—" : `${Math.round(g.accuracy * 100)} %`],
        ["Temps moyen", g.averageResponseTime === null ? "—" : `${g.averageResponseTime.toFixed(1).replace(".", ",")} s`],
        ["Parties parfaites", formatNumber(g.perfectGames)],
        ["Meilleur score", g.games ? formatNumber(g.bestScore) : "—"],
        ["Thèmes joués", formatNumber(g.themesPlayed)],
        ["Record survie", g.survivalBest ? formatNumber(g.survivalBest) : "—"],
      ]}
      records={records}
      history={state.history.map((h) => ({
        id: h.gameId, theme: byId.get(h.themeId), mode: h.mode, correct: h.correct, total: h.total, score: h.score, playedAt: h.playedAt,
      }))}
      favorites={favorites}
      footer={
        accountsEnabled ? (
          <>
            Ta progression d&apos;invité reste sur cet appareil.{" "}
            <Link href="/signup" className="font-medium text-primary hover:underline">Crée un compte</Link> pour la garder
            sur tous tes appareils et apparaître dans les classements.
          </>
        ) : (
          "Ta progression est enregistrée sur cet appareil. Les comptes ne sont pas activés sur ce serveur."
        )
      }
    />
  );
}
