"use client";

import { use } from "react";
import { Ban, VolumeX } from "lucide-react";
import type { AccountSummary } from "@/lib/auth/session";
import { formatSanctionEnd } from "@/lib/admin/format";

/** Tells a banned or muted player why, and until when. */
export function RestrictionNotice({ account: accountPromise }: { account: Promise<AccountSummary> }) {
  const account = use(accountPromise);
  if (!account.banned && !account.muted) return null;
  return (
    <div className="mb-6 space-y-2">
      {account.banned && (
        <p role="alert" className="flex items-start gap-2 rounded-lg border border-error/40 bg-error-soft px-4 py-3 text-sm text-error">
          <Ban className="mt-0.5 size-4 shrink-0" />
          <span>
            Ton compte est suspendu {formatSanctionEnd(account.banned.until)}. Tu ne peux ni jouer avec ce compte ni récupérer de récompenses.
            {account.banned.reason && <> Raison : {account.banned.reason}</>}
          </span>
        </p>
      )}
      {account.muted && (
        <p className="flex items-start gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          <VolumeX className="mt-0.5 size-4 shrink-0" />
          <span>
            Ton compte est en sourdine {formatSanctionEnd(account.muted.until)} : tu ne pourras pas écrire de messages.
            {account.muted.reason && <> Raison : {account.muted.reason}</>}
          </span>
        </p>
      )}
    </div>
  );
}
