"use client";

import { Heart } from "lucide-react";
import { playerActions, useHydrated, useLocalPlayer } from "@/lib/player/local-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({
  slug,
  name,
  className,
  variant = "overlay",
}: {
  slug: string;
  name: string;
  className?: string;
  variant?: "overlay" | "inline";
}) {
  const hydrated = useHydrated();
  const { favorites } = useLocalPlayer();
  const active = hydrated && favorites.includes(slug);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        playerActions.toggleFavorite(slug);
      }}
      aria-pressed={active}
      aria-label={active ? `Retirer ${name} des favoris` : `Ajouter ${name} aux favoris`}
      className={cn(
        "flex cursor-pointer items-center justify-center transition-colors",
        variant === "overlay"
          ? "size-7 rounded-md bg-black/35 text-white/85 backdrop-blur-sm hover:bg-black/55 hover:text-white"
          : "h-9 gap-2 rounded-md border border-border px-3 text-sm text-fg hover:bg-surface-hover",
        className,
      )}
    >
      <Heart className={cn("size-4", active && "fill-current", active && variant === "inline" && "text-error")} />
      {variant === "inline" && (active ? "Favori" : "Ajouter aux favoris")}
    </button>
  );
}
