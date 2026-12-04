import Link from "next/link";
import type { ThemeSummary } from "@/lib/data";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "./favorite-button";
import { ThemeCover } from "./theme-cover";
import { ThemeLevelChip } from "./theme-level";

export type QuizCardTheme = Pick<ThemeSummary, "id" | "slug" | "name" | "visual" | "questionCount"> & {
  category: { name: string };
};

export function QuizCard({ theme, className }: { theme: QuizCardTheme; className?: string }) {
  return (
    <Link
      href={`/quiz/${theme.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-colors hover:border-border-strong hover:bg-surface-hover",
        className,
      )}
    >
      <div className="relative">
        <ThemeCover visual={theme.visual} name={theme.name} className="aspect-[16/10] w-full transition-transform duration-300 group-hover:scale-[1.02]" />
        <FavoriteButton slug={theme.slug} name={theme.name} className="absolute right-2 top-2" />
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="truncate text-sm font-semibold text-fg">{theme.name}</h3>
        <p className="truncate text-xs text-muted">
          {theme.category.name} · {theme.questionCount} questions
        </p>
        <div className="mt-1.5">
          <ThemeLevelChip themeId={theme.id} />
        </div>
      </div>
    </Link>
  );
}

/** Toolkit for horizontally scrolling rows on mobile, grid on desktop. */
export function CardRail({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "qm-scroll -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 lg:grid-cols-4 xl:grid-cols-5 [&>*]:w-[44vw] [&>*]:max-w-[220px] [&>*]:shrink-0 [&>*]:snap-start md:[&>*]:w-auto md:[&>*]:max-w-none",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Section({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-fg">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
