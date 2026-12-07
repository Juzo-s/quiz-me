"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Check, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AdminResult } from "@/lib/admin/actions";
import { publishDraftsAction, setQuestionStatusAction } from "@/lib/admin/question-actions";
import { STATUS_LABEL } from "@/lib/admin/questions";
import type { ContentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const select =
  "h-9 max-w-full rounded-md border border-border bg-surface-sunken px-2 text-sm text-fg focus-visible:border-primary focus-visible:outline-none";

export function ResultLine({ result }: { result: AdminResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={cn("flex items-center gap-1 text-[13px]", result.ok ? "text-success" : "text-error")}>
      {result.ok ? <Check className="size-3.5 shrink-0" /> : <X className="size-3.5 shrink-0" />} {result.message}
    </p>
  );
}

/** Switches the theme shown in the question list. */
export function ThemePicker({ themes, value }: { themes: Array<{ id: string; name: string; status: ContentStatus }>; value: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="Thème"
      className={select}
      value={value}
      onChange={(e) => router.push(`/admin/questions?theme=${encodeURIComponent(e.target.value)}`)}
    >
      {themes.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}{t.status !== "published" ? ` (${STATUS_LABEL[t.status].toLowerCase()})` : ""}
        </option>
      ))}
    </select>
  );
}

/** Publish / deactivate / reactivate one question. */
export function QuestionStatusButtons({ id, status }: { id: string; status: ContentStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const set = (next: ContentStatus) =>
    start(async () => {
      const r = await setQuestionStatusAction([id], next).catch(() => ({ ok: false, message: "Erreur, réessaie." }));
      setError(r.ok ? null : r.message);
      if (r.ok) router.refresh();
    });
  return (
    <>
      {error && <span className="text-xs text-error">{error}</span>}
      {status === "draft" && (
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => set("published")}>
          {pending ? <Loader2 className="animate-spin" /> : <Send />} Publier
        </Button>
      )}
      {status === "published" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => set("archived")} title="Retirer des parties sans supprimer l'historique">
          {pending ? <Loader2 className="animate-spin" /> : <Archive />} Désactiver
        </Button>
      )}
      {status === "archived" && (
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => set("published")}>
          {pending ? <Loader2 className="animate-spin" /> : <ArchiveRestore />} Réactiver
        </Button>
      )}
    </>
  );
}

export function PublishDraftsButton({ themeId, count }: { themeId: string; count: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);
  return (
    <span className="flex items-center gap-2">
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await publishDraftsAction(themeId).catch(() => ({ ok: false, message: "Erreur, réessaie." }));
            setResult(r);
            if (r.ok) router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <Send />} Publier les {count} brouillon{count > 1 ? "s" : ""}
      </Button>
      <ResultLine result={result} />
    </span>
  );
}
