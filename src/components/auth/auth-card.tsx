import { Info } from "lucide-react";
import { accountsEnabled } from "@/lib/auth/session";

export function AuthCard({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-6">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {description ? <p className="mt-1 text-[13px] text-muted">{description}</p> : null}
      <div className="mt-5">
        {accountsEnabled() ? (
          children
        ) : (
          <div className="flex items-start gap-2 rounded-md border border-dashed border-border px-3 py-3 text-[13px] text-muted">
            <Info className="mt-0.5 size-4 shrink-0 text-subtle" />
            <span>Les comptes ne sont pas activés sur ce serveur (base de données non configurée). Tu peux jouer en invité.</span>
          </div>
        )}
      </div>
    </div>
  );
}
