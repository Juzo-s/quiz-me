"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { ACCOUNT_NAV, MOBILE_NAV, PRIMARY_NAV, isActive } from "@/lib/navigation";
import { Sheet, SheetClose, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const pathname = usePathname();
  const mainHrefs = new Set(MOBILE_NAV.map((i) => i.href));
  const more = [...PRIMARY_NAV, ...ACCOUNT_NAV].filter((i) => !mainHrefs.has(i.href));
  const moreActive = more.some((i) => isActive(pathname, i.href));

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-sidebar/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {MOBILE_NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn("flex h-14 flex-col items-center justify-center gap-1 text-[10.5px]", active ? "text-fg" : "text-muted")}
          >
            <Icon className={cn("size-5", active && "text-primary")} />
            {item.label}
          </Link>
        );
      })}
      <Sheet>
        <SheetTrigger className={cn("flex h-14 cursor-pointer flex-col items-center justify-center gap-1 text-[10.5px]", moreActive ? "text-fg" : "text-muted")}>
          <Menu className={cn("size-5", moreActive && "text-primary")} />
          Plus
        </SheetTrigger>
        <SheetContent title="Plus">
          <div className="grid grid-cols-3 gap-2">
            {more.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <SheetClose asChild key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border border-border p-3 text-xs",
                      active ? "bg-surface-hover text-fg" : "text-muted",
                    )}
                  >
                    <Icon className={cn("size-5", active && "text-primary")} />
                    {item.label}
                    {item.comingInPhase && <span className="text-[10px] text-subtle">Bientôt</span>}
                  </Link>
                </SheetClose>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
