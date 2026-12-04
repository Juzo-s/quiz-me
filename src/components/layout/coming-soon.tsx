import Link from "next/link";
import { Check, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** Honest placeholder for a section planned in a later roadmap phase. */
export function ComingSoon({
  icon: Icon,
  title,
  phase,
  summary,
  features,
}: {
  icon: LucideIcon;
  title: string;
  phase: number;
  summary: string;
  features: string[];
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-4">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
          <Icon className="size-6" />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
            <Badge variant="outline">Phase {phase} de la roadmap</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">{summary}</p>
        </div>
      </div>
      <div className="rounded-lg border border-border bg-surface p-5">
        <p className="text-sm font-medium">Prévu dans cette section</p>
        <ul className="mt-3 space-y-2">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2 text-[13px] text-muted">
              <Check className="mt-0.5 size-3.5 shrink-0 text-subtle" /> {f}
            </li>
          ))}
        </ul>
      </div>
      <Button asChild variant="secondary">
        <Link href="/explore">En attendant, jouer en solo</Link>
      </Button>
    </div>
  );
}
