import Image from "next/image";
import { FRAME_SCALE } from "@/lib/progression/cosmetics";
import { cn } from "@/lib/utils";

const PIXELS = { sm: 28, md: 32, lg: 48, xl: 80 } as const;

/** Player avatar: profile photo, or initials, with the equipped frame drawn around it. */
export function Avatar({
  name,
  hue = 262,
  size = "md",
  className,
  frameSrc,
  src,
}: {
  name: string;
  hue?: number;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  /** Equipped profile frame (transparent image drawn over the avatar). */
  frameSrc?: string | null;
  /** Profile photo URL. Already a small square WebP, so served as is. */
  src?: string | null;
}) {
  const initials = name.replace(/[^\p{L}\d ]/gu, "").slice(0, 2).toUpperCase() || "?";
  const sizes = { sm: "size-7 text-[11px]", md: "size-8 text-xs", lg: "size-12 text-base", xl: "size-20 text-2xl" };
  const face = src ? (
    <Image
      src={src}
      alt=""
      width={PIXELS[size] * 2}
      height={PIXELS[size] * 2}
      unoptimized
      className={cn("shrink-0 rounded-full bg-surface-hover object-cover", sizes[size].split(" ")[0], !frameSrc && className)}
    />
  ) : (
    <span
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold",
        sizes[size],
        !frameSrc && className,
      )}
      style={{ background: `hsl(${hue} 40% 26%)`, color: `hsl(${hue} 90% 88%)` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
  if (!frameSrc) return face;
  return (
    <span className={cn("relative inline-flex shrink-0 rounded-full", className)}>
      {face}
      <Image
        src={frameSrc}
        alt=""
        width={256}
        height={256}
        className="pointer-events-none absolute left-1/2 top-1/2 max-w-none -translate-x-1/2 -translate-y-1/2"
        style={{ width: `${FRAME_SCALE * 100}%`, height: "auto" }}
      />
    </span>
  );
}

/** A frame on its own (showcase), with an optional placeholder face inside. */
export function FrameImage({ src, className, muted }: { src: string; className?: string; muted?: boolean }) {
  return (
    <span className={cn("relative inline-flex aspect-square items-center justify-center", className)}>
      <span className="absolute size-[70%] rounded-full bg-surface-hover" aria-hidden="true" />
      <Image
        src={src}
        alt=""
        width={256}
        height={256}
        className={cn("relative size-full", muted && "opacity-35 grayscale")}
      />
    </span>
  );
}
