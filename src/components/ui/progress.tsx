import { cn } from "@/lib/utils";

/** Thin progress bar. `value` is 0..1. */
export function ProgressBar({
  value,
  className,
  barClassName,
  label,
}: {
  value: number;
  className?: string;
  barClassName?: string;
  label?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-hover", className)}
    >
      <div className={cn("h-full rounded-full bg-primary transition-[width] duration-300", barClassName)} style={{ width: `${pct}%` }} />
    </div>
  );
}
