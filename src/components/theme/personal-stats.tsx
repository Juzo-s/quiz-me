"use client";

import { RankEmblem } from "@/components/quiz/rank-emblem";
import { ProgressBar } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { themeStats, useHydrated, useLocalPlayer } from "@/lib/player/local-store";
import { levelFromXp } from "@/lib/progression/config";
import { formatNumber } from "@/lib/utils";

export interface ThemeStatsData {
  games: number;
  bestScore: number;
  xp: number;
  correct: number;
  answered: number;
  survivalBest: number;
}

/** Theme progression: from the account when signed in (`accountStats`), else from this device. */
export function PersonalThemeStats({ themeId, accountStats }: { themeId: string; accountStats?: ThemeStatsData }) {
  const hydrated = useHydrated();
  const state = useLocalPlayer();
  if (!accountStats && !hydrated) return <Skeleton className="h-48" />;

  const s = accountStats ?? themeStats(state, themeId);
  const lvl = levelFromXp(s.xp);
  const rows: [string, string][] = [
    ["Parties jouées", formatNumber(s.games)],
    ["Record personnel", s.games ? formatNumber(s.bestScore) : "—"],
    ["Précision", s.answered ? `${Math.round((s.correct / s.answered) * 100)} %` : "—"],
    ["Record survie", s.survivalBest ? `${formatNumber(s.survivalBest)} bonnes réponses` : "—"],
  ];

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Ma progression</p>
        <span className="text-[11px] text-subtle">{accountStats ? "Sur ton compte" : "Sur cet appareil"}</span>
      </div>
      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="text-xs text-muted">Niveau du thème</p>
          <p className="text-2xl font-semibold tabular-nums">{lvl.level}</p>
        </div>
        <p className="text-xs tabular-nums text-muted">
          {formatNumber(lvl.xpIntoLevel)} / {formatNumber(lvl.xpForLevel)} XP
        </p>
      </div>
      <ProgressBar value={lvl.ratio} className="mt-2" label="Progression du niveau" />

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="text-sm font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex items-center gap-3 rounded-md bg-surface-sunken px-3 py-2.5">
        <RankEmblem rank={null} className="size-7" />
        <div className="min-w-0">
          <p className="text-sm font-medium">Non classé</p>
          <p className="text-xs text-muted">Le rang se gagne en duel classé (phase 4–5).</p>
        </div>
      </div>
    </div>
  );
}
