import { cn } from "@/lib/utils";

/** Initials avatar. Uploaded pictures arrive with accounts (Phase 2). */
export function Avatar({
  name,
  hue = 262,
  size = "md",
  className,
  frame,
}: {
  name: string;
  hue?: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  /** Avatar frame cosmetic colour (Phase 6). */
  frame?: string;
}) {
  const initials = name.replace(/[^\p{L}\d ]/gu, "").slice(0, 2).toUpperCase() || "?";
  const sizes = { sm: "size-7 text-[11px]", md: "size-8 text-xs", lg: "size-12 text-base", xl: "size-20 text-2xl" };
  return (
    <span
      className={cn("inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold", sizes[size], className)}
      style={{
        background: `hsl(${hue} 40% 26%)`,
        color: `hsl(${hue} 90% 88%)`,
        boxShadow: frame ? `0 0 0 2px var(--color-bg), 0 0 0 4px ${frame}` : undefined,
      }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
