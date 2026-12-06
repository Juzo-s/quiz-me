"use client";

import Link from "next/link";
import { use } from "react";
import { LogIn, LogOut, Moon, Settings, Shield, Sun, User, UserPlus } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/lib/auth/actions";
import type { AccountSummary } from "@/lib/auth/session";
import { useColorScheme } from "@/lib/preferences";

export function AccountMenu({ account: accountPromise }: { account: Promise<AccountSummary> }) {
  const account = use(accountPromise);
  const [scheme, setScheme] = useColorScheme();
  const signedIn = account.status === "signed_in";
  const name = signedIn ? account.username! : account.status === "needs_profile" ? "Profil à créer" : "Invité";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="ml-1 cursor-pointer rounded-full" aria-label="Menu du compte">
          <Avatar name={signedIn ? name : "Invité"} hue={account.avatarHue ?? 262} size="sm" src={signedIn ? account.avatarUrl : null} frameSrc={account.frameSrc} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate text-sm font-medium text-fg">{name}</span>
          <span className="block truncate">
            {signedIn || account.status === "needs_profile" ? account.email : "Progression enregistrée sur cet appareil"}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {account.status === "needs_profile" ? (
          <DropdownMenuItem asChild>
            <Link href="/onboarding"><UserPlus /> Terminer mon profil</Link>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem asChild>
            <Link href="/profile"><User /> Mon profil</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/settings"><Settings /> Paramètres</Link>
        </DropdownMenuItem>
        {account.staff && (
          <DropdownMenuItem asChild>
            <Link href="/admin"><Shield /> Administration</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => setScheme(scheme === "dark" ? "light" : "dark")}>
          {scheme === "dark" ? <Sun /> : <Moon />}
          {scheme === "dark" ? "Mode clair" : "Mode sombre"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {account.status === "guest" ? (
          <>
            <DropdownMenuItem asChild>
              <Link href="/login"><LogIn /> Se connecter</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/signup"><UserPlus /> Créer un compte</Link>
            </DropdownMenuItem>
          </>
        ) : account.status === "unavailable" ? (
          <DropdownMenuItem disabled>
            <LogIn /> Se connecter
            <span className="ml-auto text-[10px] text-subtle">Non configuré</span>
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => void signOut()}>
            <LogOut /> Se déconnecter
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
