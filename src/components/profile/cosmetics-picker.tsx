"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { FrameImage } from "@/components/ui/avatar";
import { equipAction } from "@/lib/progression/actions";
import { cn } from "@/lib/utils";

export interface FrameEntry {
  id: string;
  src: string;
  label: string;
  owned: boolean;
  /** How to get it, shown on locked frames. */
  condition: string;
}

/** Frame showcase and title choice on the player's own profile. Ownership is checked by the server. */
export function CosmeticsPicker({
  frames, titles, equippedFrame, equippedTitle,
}: {
  frames: FrameEntry[];
  titles: Array<{ id: string; label: string }>;
  equippedFrame: string | null;
  equippedTitle: string | null;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [frame, setFrame] = useState(equippedFrame);
  const [title, setTitle] = useState(equippedTitle);
  const owned = frames.filter((f) => f.owned);

  const equip = (kind: "frame" | "title", id: string | null) =>
    start(async () => {
      const r = await equipAction(kind, id);
      if (!r.ok) return setError(r.message);
      setError(null);
      if (kind === "frame") setFrame(id);
      else setTitle(id);
    });

  return (
    <section aria-labelledby="cosmetics" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="cosmetics" className="flex items-center gap-2 text-base font-semibold">
          Cadres et titres {pending && <Loader2 className="size-3.5 animate-spin text-muted" />}
        </h2>
        <span className="text-xs text-muted">
          {owned.length} / {frames.length} cadres · <Link href="/missions" className="hover:text-fg">Voir les missions</Link>
        </span>
      </div>
      {error && <p className="text-[13px] text-error">{error}</p>}

      <div className="rounded-lg border border-border bg-surface p-4">
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Titre affiché</span>
          <select
            className="h-8 rounded-md border border-border bg-surface px-2 text-sm"
            value={title ?? ""}
            onChange={(e) => equip("title", e.target.value || null)}
            disabled={pending || titles.length === 0}
          >
            <option value="">{titles.length ? "Aucun" : "Aucun titre débloqué"}</option>
            {titles.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>

        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
          <li>
            <button
              type="button"
              onClick={() => equip("frame", null)}
              disabled={pending}
              className={cn(
                "flex w-full cursor-pointer flex-col items-center rounded-md border p-2 text-center hover:bg-surface-hover",
                frame === null ? "border-primary" : "border-transparent",
              )}
            >
              <span className="flex aspect-square w-full items-center justify-center">
                <span className="size-[70%] rounded-full bg-surface-hover" />
              </span>
              <span className="mt-1 text-[11px] text-muted">Sans cadre</span>
            </button>
          </li>
          {frames.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => f.owned && equip("frame", f.id)}
                disabled={pending || !f.owned}
                title={f.owned ? `Équiper ${f.label}` : f.condition}
                className={cn(
                  "relative flex w-full flex-col items-center rounded-md border p-2 text-center",
                  f.owned ? "cursor-pointer hover:bg-surface-hover" : "cursor-not-allowed",
                  frame === f.id ? "border-primary" : "border-transparent",
                )}
              >
                <FrameImage src={f.src} className="w-full" muted={!f.owned} />
                {frame === f.id && <Check className="absolute right-1.5 top-1.5 size-3.5 text-primary" />}
                <span className={cn("mt-1 line-clamp-1 text-[11px]", f.owned ? "text-fg" : "text-subtle")}>{f.label}</span>
                {!f.owned && <span className="line-clamp-2 text-[10px] leading-3 text-subtle">{f.condition}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
