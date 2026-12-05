"use client";

import Link from "next/link";
import { use } from "react";
import { Coins } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { AccountSummary } from "@/lib/auth/session";
import { formatNumber } from "@/lib/utils";

/** Quiz Points balance in the header. The number comes from the server. */
export function QpBalance({ account: accountPromise }: { account: Promise<AccountSummary> }) {
  const account = use(accountPromise);
  const signedIn = account.status === "signed_in";
  const qp = account.qp ?? 0;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium text-fg hover:bg-surface-hover sm:flex"
          aria-label={`Solde de Quiz Points : ${qp}`}
        >
          <Coins className="size-3.5 text-legendary" />
          <span className="tabular-nums">{formatNumber(qp)}</span>
          <span className="text-muted">QP</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <p className="font-medium">Quiz Points</p>
        <p className="mt-1 text-[13px] text-muted">
          {signedIn
            ? "Gagnés en terminant des parties, en gardant ta série et avec les missions. Ils serviront à la boutique (cosmétiques uniquement)."
            : "Crée un compte pour gagner des QP avec tes parties et les missions."}
        </p>
        <Button asChild size="sm" variant="secondary" className="mt-3 w-full">
          <Link href={signedIn ? "/missions" : "/signup"}>{signedIn ? "Voir les missions" : "Créer un compte"}</Link>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
