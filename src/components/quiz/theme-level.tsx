"use client";

import { themeLevel, themeStats, useHydrated, useLocalPlayer } from "@/lib/player/local-store";

/** Player level on a theme, from local progression. */
export function ThemeLevelChip({ themeId }: { themeId: string }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  if (!hydrated) return <span className="h-4 w-12" />;
  const stats = themeStats(state, themeId);
  if (stats.games === 0) return <span className="text-[11px] text-subtle">Non joué</span>;
  const lvl = themeLevel(state, themeId);
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
      Niv. {lvl.level}
      <span className="h-1 w-8 overflow-hidden rounded-full bg-surface-hover">
        <span className="block h-full bg-primary" style={{ width: `${Math.round(lvl.ratio * 100)}%` }} />
      </span>
    </span>
  );
}
