import Image from "next/image";
import type { RankDef } from "@/lib/progression/config";
import { cn } from "@/lib/utils";

/**
 * Rank emblem. Artwork supplied by the project owner (docs/brand/ranks-source.png),
 * cut out to transparent PNGs in /public/ranks. The art is drawn for dark
 * backgrounds, so in light mode it sits on a small dark backdrop.
 * `rank = null` renders the "unranked" outline.
 */
export function RankEmblem({ rank, className }: { rank: RankDef | null; className?: string }) {
  if (!rank) {
    return (
      <svg viewBox="0 0 24 24" className={cn("size-6", className)} role="img" aria-label="Non classé">
        <path
          d="M12 3 L20 7.5 V16.5 L12 21 L4 16.5 V7.5 Z"
          fill="none"
          stroke="var(--color-subtle)"
          strokeWidth="1.5"
          strokeDasharray="2 2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <span className={cn("relative inline-flex size-6 shrink-0 rounded-md bg-emblem-backdrop", className)}>
      <Image src={rank.image} alt={`Rang ${rank.name}`} fill sizes="96px" className="object-contain p-[6%]" />
    </span>
  );
}
