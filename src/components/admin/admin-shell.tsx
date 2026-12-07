import Link from "next/link";
import { BarChart3, ListChecks, Shield, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { mayDo, type AdminAction } from "@/lib/admin/permissions";
import { ROLE_LABEL, topRole, type Role } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin", label: "Statistiques", icon: BarChart3, needs: "view_stats" },
  { href: "/admin/players", label: "Joueurs", icon: Users, needs: "view_players" },
  { href: "/admin/questions", label: "Questions", icon: ListChecks, needs: "manage_questions" },
] as const satisfies ReadonlyArray<{ href: string; label: string; icon: unknown; needs: AdminAction }>;

export function AdminHeader({ active, roles }: { active: (typeof TABS)[number]["href"]; roles: readonly Role[] }) {
  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-md bg-primary-soft text-primary">
          <Shield className="size-4" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
        <Badge variant="primary">{ROLE_LABEL[topRole(roles)]}</Badge>
      </div>
      <nav className="flex gap-1 border-b border-border" aria-label="Sections d'administration">
        {TABS.filter((t) => mayDo(roles, t.needs)).map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.href === active ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm transition-colors",
              t.href === active ? "border-primary text-fg" : "border-transparent text-muted hover:text-fg",
            )}
          >
            <t.icon className="size-4" /> {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function AccessDenied() {
  return (
    <div className="mx-auto max-w-md space-y-2 rounded-xl border border-border bg-surface p-6 text-center">
      <Shield className="mx-auto size-5 text-muted" />
      <p className="font-semibold">Accès réservé à l&apos;équipe</p>
      <p className="text-[13px] text-muted">Cette page demande un rôle de modérateur ou d&apos;administrateur.</p>
    </div>
  );
}

export function AdminUnavailable() {
  return (
    <div className="mx-auto max-w-md space-y-2 rounded-xl border border-border bg-surface p-6 text-center">
      <p className="font-semibold">Administration indisponible</p>
      <p className="text-[13px] text-muted">
        La base de données n&apos;est pas prête pour l&apos;administration. Lance la migration admin dans Supabase.
      </p>
    </div>
  );
}
