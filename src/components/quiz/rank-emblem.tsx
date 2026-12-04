import type { RankDef } from "@/lib/progression/config";
import { cn } from "@/lib/utils";

/** Rank emblem: polygon whose number of sides grows with prestige. */
export function RankEmblem({ rank, className }: { rank: RankDef | null; className?: string }) {
  const color = rank?.color ?? "var(--color-subtle)";
  const sides = rank?.sides ?? 4;
  const pts = polygon(sides, 11, 12, 12);
  const inner = polygon(sides, 6.5, 12, 12);
  return (
    <svg viewBox="0 0 24 24" className={cn("size-6", className)} role="img" aria-label={rank ? `Rang ${rank.name}` : "Non classé"}>
      <polygon points={pts} fill={rank ? `color-mix(in srgb, ${color} 18%, transparent)` : "none"} stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeDasharray={rank ? undefined : "2 2"} />
      {rank && <polygon points={inner} fill={color} />}
      {rank?.id === "legend" && <circle cx="12" cy="12" r="2" fill="var(--color-bg)" />}
    </svg>
  );
}

function polygon(n: number, r: number, cx: number, cy: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}
