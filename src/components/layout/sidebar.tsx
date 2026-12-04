"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ACCOUNT_NAV, PRIMARY_NAV, isActive, type NavItem } from "@/lib/navigation";
import { useSidebarCollapsed } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, toggle] = useSidebarCollapsed();

  return (
    <aside
      className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200 md:flex collapsed:w-[68px]"
      aria-label="Navigation principale"
    >
      <div className="flex h-14 items-center px-4 collapsed:justify-center collapsed:px-0">
        <Link href="/" className="rounded-md" aria-label="Quiz Me, accueil">
          <Logo collapsed={collapsed} />
        </Link>
      </div>

      <nav className="flex flex-1 flex-col gap-0.5 px-3 pt-2 collapsed:px-2">
        {PRIMARY_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
        ))}
        <div className="my-3 h-px bg-border" />
        {ACCOUNT_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(pathname, item.href)} />
        ))}
      </nav>

      <div className="border-t border-border p-3 collapsed:px-2">
        <button
          type="button"
          onClick={toggle}
          className="flex h-9 w-full cursor-pointer items-center gap-3 rounded-md px-2.5 text-[13px] text-muted transition-colors hover:bg-surface-hover hover:text-fg collapsed:justify-center collapsed:px-0"
          aria-label={collapsed ? "Déplier la barre latérale" : "Réduire la barre latérale"}
          aria-expanded={!collapsed}
        >
          {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
          <span className="collapsed:hidden">Réduire</span>
        </button>
      </div>
    </aside>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-md px-2.5 text-sm transition-colors collapsed:justify-center collapsed:px-0",
        active ? "bg-surface-hover text-fg" : "text-muted hover:bg-surface-hover/60 hover:text-fg",
      )}
    >
      {active && <span className="absolute -left-3 top-2 h-5 w-0.5 rounded-r bg-primary collapsed:-left-2" />}
      <Icon className={cn("size-[18px] shrink-0", active && "text-primary")} />
      <span className="truncate collapsed:hidden">{item.label}</span>
      {item.comingInPhase && (
        <span className="ml-auto rounded-sm border border-border px-1 text-[10px] text-subtle collapsed:hidden">
          Bientôt
        </span>
      )}
      <span className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs text-fg shadow-card collapsed:group-hover:block collapsed:group-focus-visible:block">
        {item.label}
      </span>
    </Link>
  );
}
