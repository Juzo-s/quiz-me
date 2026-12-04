import { cn } from "@/lib/utils";

/**
 * Quiz Me brand, redrawn in vector from the logo provided by the owner
 * (docs/brand/quizme-logo-source.png): a speech-bubble "Q" holding a "?",
 * "Me" in the primary violet, crowned in gold.
 *
 * Colours come from tokens, so it adapts to dark and light modes.
 * The glow of the source artwork is intentionally dropped in the UI
 * (design rule: no omnipresent neon effects).
 */

/** Speech-bubble Q with a question mark. Used alone when space is tight. */
export function QMark({ className, tile = false }: { className?: string; tile?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn("size-8 shrink-0", className)}>
      {tile && <rect width="40" height="40" rx="10" fill="var(--color-primary)" />}
      <g transform={tile ? "translate(4 4) scale(0.8)" : undefined}>
        {/* bubble ring + tail */}
        <circle cx="19" cy="18.5" r="13.5" fill="none" stroke={tile ? "#fff" : "currentColor"} strokeWidth="6.5" />
        <path d="M24.5 28.5 L37 37.5 L32.5 24 Z" fill={tile ? "#fff" : "currentColor"} strokeLinejoin="round" />
        {/* question mark */}
        <path
          d="M14.6 15.2 a4.5 4.5 0 1 1 6.2 4.2 c-1.4 .6 -1.8 1.4 -1.8 2.9"
          fill="none"
          stroke={tile ? "#fff" : "var(--color-primary)"}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="19" cy="26.3" r="2.1" fill={tile ? "#fff" : "var(--color-primary)"} />
      </g>
    </svg>
  );
}

function Crown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 16" aria-hidden="true" className={className}>
      <path
        d="M2 4.5 L7.5 9 L12 1.5 L16.5 9 L22 4.5 L20 14.5 H4 Z"
        fill="var(--color-legendary)"
        stroke="var(--color-legendary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Kept for compatibility: the compact mark. */
export function LogoMark({ className }: { className?: string }) {
  return <QMark className={cn("text-fg", className)} />;
}

export function Logo({ collapsed = false, className }: { collapsed?: boolean; className?: string }) {
  if (collapsed) {
    return (
      <span className={cn("flex items-center text-fg", className)}>
        <QMark className="size-8" />
        <span className="sr-only">Quiz Me</span>
      </span>
    );
  }
  return (
    <span className={cn("flex items-center text-fg", className)} aria-label="Quiz Me" role="img">
      <QMark className="size-[26px]" />
      <span aria-hidden="true" className="-ml-px text-[22px] font-extrabold leading-none tracking-[-0.03em]">
        uiz
      </span>
      <span aria-hidden="true" className="relative ml-1.5 text-[22px] font-extrabold leading-none tracking-[-0.03em] text-primary">
        Me
        <Crown className="absolute -right-1.5 -top-[11px] h-[11px] w-[15px] rotate-[8deg]" />
      </span>
    </span>
  );
}
