"use client";

import Link from "next/link";
import { Bell, Coins, LogIn, Moon, Settings, Sun, User } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useColorScheme } from "@/lib/preferences";
import { GlobalSearch, type SearchEntry } from "./global-search";

export function Header({ searchEntries }: { searchEntries: SearchEntry[] }) {
  const [scheme, setScheme] = useColorScheme();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-bg/85 px-4 backdrop-blur md:px-6">
      <Link href="/" className="md:hidden" aria-label="Quiz Me, accueil">
        <Logo collapsed />
      </Link>
      <GlobalSearch entries={searchEntries} />

      <div className="ml-auto flex items-center gap-1.5">
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="hidden h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border px-2.5 text-[13px] font-medium text-fg hover:bg-surface-hover sm:flex"
              aria-label="Solde de Quiz Points : 0"
            >
              <Coins className="size-3.5 text-legendary" />
              <span className="tabular-nums">0</span>
              <span className="text-muted">QP</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-72">
            <p className="font-medium">Quiz Points</p>
            <p className="mt-1 text-[13px] text-muted">
              La monnaie cosmétique de Quiz Me. Les gains de QP et la boutique arrivent avec la phase 6 de la roadmap.
            </p>
          </PopoverContent>
        </Popover>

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

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="ml-1 cursor-pointer rounded-full" aria-label="Menu du compte">
              <Avatar name="Invité" hue={262} size="sm" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <span className="block text-sm font-medium text-fg">Invité</span>
              <span className="block">Progression enregistrée sur cet appareil</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile"><User /> Mon profil</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings"><Settings /> Paramètres</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setScheme(scheme === "dark" ? "light" : "dark")}>
              {scheme === "dark" ? <Sun /> : <Moon />}
              {scheme === "dark" ? "Mode clair" : "Mode sombre"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled>
              <LogIn /> Se connecter
              <span className="ml-auto text-[10px] text-subtle">Phase 2</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
