"use client";

import Link from "next/link";
import { Suspense } from "react";
import { Bell } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import type { AccountSummary } from "@/lib/auth/session";
import { AccountMenu } from "./account-menu";
import { GlobalSearch, type SearchEntry } from "./global-search";
import { QpBalance } from "./qp-balance";

export function Header({ searchEntries, account }: { searchEntries: SearchEntry[]; account: Promise<AccountSummary> }) {

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/85 px-4 backdrop-blur md:px-6">
      <Link href="/" className="md:hidden" aria-label="Quiz Me, accueil">
        <Logo collapsed />
      </Link>
      <GlobalSearch entries={searchEntries} />

      <div className="ml-auto flex items-center gap-1.5">
        <Suspense fallback={<Skeleton className="hidden h-8 w-16 sm:block" />}>
          <QpBalance account={account} />
        </Suspense>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Notifications">
              <Bell />
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <p className="text-sm font-medium">Notifications</p>
            <div className="mt-3 flex flex-col items-center gap-1 rounded-md border border-dashed border-border px-4 py-6 text-center">
              <Bell className="size-4 text-subtle" />
              <p className="text-[13px] text-fg">Aucune notification</p>
              <p className="text-xs text-muted">Invitations, amis et récompenses apparaîtront ici.</p>
            </div>
          </PopoverContent>
        </Popover>

        <Suspense fallback={<Skeleton className="ml-1 size-7 rounded-full" />}>
          <AccountMenu account={account} />
        </Suspense>
      </div>
    </header>
  );
}
