import Link from "next/link";
import { Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PlayerRow } from "@/lib/admin/service.server";
import { formatNumber, formatRelativeDate } from "@/lib/utils";

export function PlayerSearch({ query }: { query: string }) {
  return (
    <form action="/admin/players" className="flex gap-2" role="search">
      <Input name="q" defaultValue={query} placeholder="Chercher un pseudo" aria-label="Pseudo" maxLength={30} className="max-w-sm" />
      <Button type="submit" variant="secondary"><Search /> Chercher</Button>
    </form>
  );
}

export function PlayerList({ players, query }: { players: PlayerRow[]; query: string }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold">{query ? `Résultats pour « ${query} »` : "Derniers inscrits"}</h2>
      {players.length === 0 ? (
        <p className="text-[13px] text-muted">Aucun joueur trouvé.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {players.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/players?id=${p.id}`} className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-surface-hover">
                <Avatar name={p.username} hue={p.avatarHue} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.username}</span>
                  <span className="block text-xs text-muted">{p.countryCode} · inscrit {formatRelativeDate(p.createdAt)}</span>
                </span>
                {p.restriction.banned && <Badge variant="error">Banni</Badge>}
                {p.restriction.muted && <Badge variant="outline">Sourdine</Badge>}
                <span className="text-xs tabular-nums text-legendary">{formatNumber(p.qp)} QP</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
