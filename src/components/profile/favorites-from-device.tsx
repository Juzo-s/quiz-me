"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { EmptyState } from "@/components/ui/empty-state";
import { useHydrated, useLocalPlayer } from "@/lib/player/local-store";
import type { ThemeRef } from "./profile-view";

/** Favourites are still kept per device; they move to the account with the next data step. */
export function FavoritesFromDevice({ themes }: { themes: ThemeRef[] }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  const favorites = hydrated
    ? state.favorites.map((s) => themes.find((t) => t.slug === s)).filter((t): t is ThemeRef => Boolean(t))
    : [];
  return favorites.length ? (
    <div className="flex flex-wrap gap-2">
      {favorites.map((t) => (
        <Link key={t.id} href={`/quiz/${t.slug}`} className="flex items-center gap-2 rounded-md border border-border bg-surface py-1 pl-1 pr-3 text-sm hover:bg-surface-hover">
          <ThemeCover visual={t.visual} name={t.name} size="tile" className="size-7 rounded" />
          {t.name}
        </Link>
      ))}
    </div>
  ) : (
    <EmptyState icon={Heart} title="Aucun favori" description="Ajoute des thèmes en favori pour les afficher ici (enregistrés sur cet appareil)." />
  );
}
