import Image from "next/image";
import type { ThemeVisual } from "@/lib/types";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "@/components/brand/icon";

/**
 * Original generated cover art for a theme: a tinted surface, a geometric
 * pattern and the theme glyph. When the theme has a supplied cover picture
 * (`visual.imageUrl`), that picture is shown instead.
 */
export function ThemeCover({
  visual,
  name,
  className,
  size = "card",
}: {
  visual: ThemeVisual;
  name: string;
  className?: string;
  size?: "card" | "banner" | "tile";
}) {
  const { hue, icon, pattern, imageUrl, imagePosition } = visual;
  if (imageUrl) {
    return (
      <div className={cn("relative isolate overflow-hidden bg-surface", className)} role="img" aria-label={`Illustration du thème ${name}`}>
        <Image
          src={imageUrl}
          alt=""
          fill
          loading={size === "banner" ? "eager" : "lazy"}
          sizes={size === "banner" ? "(min-width: 768px) 60vw, 100vw" : size === "tile" ? "48px" : "(min-width: 768px) 25vw, 50vw"}
          className="object-cover"
          style={{ objectPosition: imagePosition }}
        />
      </div>
    );
  }
  const bg = `hsl(${hue} 45% var(--qm-cover-l))`;
  const fg = `hsl(${hue} 90% 85%)`;
  const line = `hsl(${hue} 70% 70% / 0.18)`;
  const initials = name
    .split(/\s+/)
    .filter((w) => /^[\p{L}\d]/u.test(w))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

  return (
    <div
      className={cn("relative isolate overflow-hidden", className)}
      style={{ backgroundColor: bg }}
      role="img"
      aria-label={`Illustration du thème ${name}`}
    >
      <svg className="absolute inset-0 -z-10 size-full" aria-hidden="true">
        <defs>
          <Pattern id={`p-${pattern}-${hue}`} kind={pattern} color={line} />
        </defs>
        <rect width="100%" height="100%" fill={`url(#p-${pattern}-${hue})`} />
      </svg>
      <div
        className="absolute -bottom-1/4 -right-[12%] -z-10 aspect-square w-2/3 rounded-full"
        style={{ background: `hsl(${hue} 60% var(--qm-cover-l2))` }}
      />
      <DynamicIcon
        name={icon}
        strokeWidth={1.5}
        className={cn(
          "absolute",
          size === "banner" ? "bottom-6 right-8 size-28 md:size-36" : size === "tile" ? "bottom-2 right-2 size-8" : "bottom-3 right-3 size-14",
        )}
        style={{ color: fg }}
      />
      {size !== "tile" && (
        <span
          className={cn(
            "absolute left-3 top-2.5 font-mono font-semibold tracking-tight",
            size === "banner" ? "text-sm" : "text-[11px]",
          )}
          style={{ color: fg, opacity: 0.8 }}
        >
          {initials}
        </span>
      )}
    </div>
  );
}

function Pattern({ id, kind, color }: { id: string; kind: ThemeVisual["pattern"]; color: string }) {
  const common = { id, patternUnits: "userSpaceOnUse" as const };
  switch (kind) {
    case "grid":
      return (
        <pattern {...common} width="16" height="16">
          <path d="M16 0H0V16" fill="none" stroke={color} strokeWidth="1" />
        </pattern>
      );
    case "dots":
      return (
        <pattern {...common} width="12" height="12">
          <circle cx="2" cy="2" r="1.2" fill={color} />
        </pattern>
      );
    case "diagonal":
      return (
        <pattern {...common} width="10" height="10" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="10" stroke={color} strokeWidth="2" />
        </pattern>
      );
    case "rings":
      return (
        <pattern {...common} width="28" height="28">
          <circle cx="14" cy="14" r="9" fill="none" stroke={color} strokeWidth="1" />
        </pattern>
      );
    case "waves":
      return (
        <pattern {...common} width="24" height="12">
          <path d="M0 6 Q6 0 12 6 T24 6" fill="none" stroke={color} strokeWidth="1.2" />
        </pattern>
      );
    case "hex":
      return (
        <pattern {...common} width="18" height="31">
          <path d="M9 0 L18 5.2 V15.6 L9 20.8 L0 15.6 V5.2 Z M9 20.8 V31" fill="none" stroke={color} strokeWidth="1" />
        </pattern>
      );
  }
}
