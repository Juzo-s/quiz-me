"use client";

import { useState, useTransition } from "react";
import { Check, Gift, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { claimAllAction, claimRewardAction, rerollMissionAction, type ActionResult } from "@/lib/progression/actions";
import { cn } from "@/lib/utils";

function useAction() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      try {
        setResult(await fn());
      } catch {
        setResult({ ok: false, message: "Erreur, réessaie." });
      }
    });
  return { pending, result, run };
}

/** "Récupérer" button. The server checks the reward is earned and credits it once. */
export function ClaimButton({ refId, label = "Récupérer", className }: { refId: string; label?: string; className?: string }) {
  const { pending, result, run } = useAction();
  if (result?.ok) {
    return (
      <span className={cn("inline-flex h-8 items-center gap-1 text-[13px] font-medium text-success", className)}>
        <Check className="size-3.5" /> {result.message}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex flex-col items-end gap-0.5", className)}>
      <Button size="sm" onClick={() => run(() => claimRewardAction(refId))} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Gift />} {label}
      </Button>
      {result && !result.ok && <span className="text-[11px] text-error">{result.message}</span>}
    </span>
  );
}

export function ClaimAllButton({ count }: { count: number }) {
  const { pending, result, run } = useAction();
  if (count === 0 && !result) return null;
  return (
    <span className="inline-flex items-center gap-2">
      {result && <span className={cn("text-[13px]", result.ok ? "text-success" : "text-muted")}>{result.message}</span>}
      {count > 0 && (
        <Button size="sm" onClick={() => run(claimAllAction)} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Gift />} Tout récupérer ({count})
        </Button>
      )}
    </span>
  );
}

export function RerollButton({ slot }: { slot: number }) {
  const { pending, result, run } = useAction();
  return (
    <span className="inline-flex items-center gap-1">
      <Button
        size="icon"
        variant="ghost"
        className="size-7"
        onClick={() => run(() => rerollMissionAction(slot))}
        disabled={pending}
        aria-label="Changer cette mission (une fois par jour)"
        title="Changer cette mission (une fois par jour)"
      >
        <RefreshCw className={cn("size-3.5", pending && "animate-spin")} />
      </Button>
      {result && !result.ok && <span className="text-[11px] text-error">{result.message}</span>}
    </span>
  );
}
