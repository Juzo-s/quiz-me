import { formatNumber } from "@/lib/utils";
import type { SiteStats } from "@/lib/admin/service.server";

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-4 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{formatNumber(value)}</dd>
      {note && <dd className="mt-0.5 text-xs text-muted">{note}</dd>}
    </div>
  );
}

const DAY = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const dayLabel = (date: string) => DAY.format(new Date(`${date}T00:00:00Z`));

/** Games finished per day, last 14 days (one series: no legend, the title names it). */
function DailyChart({ daily }: { daily: SiteStats["daily"] }) {
  const max = Math.max(1, ...daily.map((d) => d.games));
  return (
    <section aria-labelledby="daily-title" className="rounded-lg border border-border bg-surface p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="daily-title" className="text-sm font-semibold">Parties terminées par jour</h2>
        <span className="text-xs text-muted">14 derniers jours · max {formatNumber(max)}</span>
      </div>
      <div className="mt-4 flex h-40 items-end gap-[2px] border-b border-border" aria-hidden="true">
        {daily.map((d) => (
          <div key={d.date} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[4px] bg-primary transition-opacity group-hover:opacity-80"
              style={{ height: `${(d.games / max) * 100}%`, minHeight: d.games ? 2 : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-border bg-surface px-2 py-1 text-xs shadow-card group-hover:block">
              <p className="font-medium">{dayLabel(d.date)}</p>
              <p className="text-muted">{formatNumber(d.games)} parties · {formatNumber(d.players)} joueurs · {formatNumber(d.signups)} inscrits</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted" aria-hidden="true">
        <span>{daily[0] && dayLabel(daily[0].date)}</span>
        <span>{daily.at(-1) && dayLabel(daily.at(-1)!.date)}</span>
      </div>
      <details className="mt-3 text-[13px]">
        <summary className="cursor-pointer text-muted hover:text-fg">Voir le tableau</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <thead className="text-xs text-muted">
            <tr><th className="py-1 font-medium">Jour</th><th className="font-medium">Parties</th><th className="font-medium">Joueurs actifs</th><th className="font-medium">Inscriptions</th></tr>
          </thead>
          <tbody>
            {[...daily].reverse().map((d) => (
              <tr key={d.date} className="border-t border-border">
                <td className="py-1">{dayLabel(d.date)}</td><td>{formatNumber(d.games)}</td><td>{formatNumber(d.players)}</td><td>{formatNumber(d.signups)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

export function StatsDashboard({ stats }: { stats: SiteStats }) {
  const accuracy = stats.answers ? Math.round((stats.correct / stats.answers) * 100) : 0;
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Comptes joueurs" value={stats.players} note={`+${formatNumber(stats.players24h)} en 24 h · +${formatNumber(stats.players7d)} en 7 j`} />
        <Tile label="Joueurs actifs (24 h)" value={stats.active24h} note={`${formatNumber(stats.active7d)} sur 7 jours`} />
        <Tile label="Parties terminées (comptes)" value={stats.games} note={`${formatNumber(stats.games24h)} en 24 h · ${formatNumber(stats.games7d)} en 7 j`} />
        <Tile label="Parties lancées (24 h)" value={stats.started24h} note={`dont ${formatNumber(stats.guestStarted24h)} par des invités`} />
        <Tile label="Réponses données" value={stats.answers} note={`${accuracy} % de bonnes réponses`} />
        <Tile label="QP en circulation" value={stats.qpBalance} note={`${formatNumber(stats.qpEarned)} gagnés au total`} />
        <Tile label="Contenu publié" value={stats.questions} note={`questions dans ${formatNumber(stats.themes)} thèmes`} />
        <Tile label="Sanctions actives" value={stats.banned + stats.muted} note={`${formatNumber(stats.banned)} bannis · ${formatNumber(stats.muted)} en sourdine`} />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <DailyChart daily={stats.daily} />
        <section aria-labelledby="top-title" className="rounded-lg border border-border bg-surface p-4">
          <h2 id="top-title" className="text-sm font-semibold">Thèmes les plus joués (7 j)</h2>
          {stats.topThemes.length === 0 ? (
            <p className="mt-3 text-[13px] text-muted">Aucune partie de compte cette semaine.</p>
          ) : (
            <ol className="mt-3 space-y-2 text-sm">
              {stats.topThemes.map((t, i) => (
                <li key={t.themeId} className="flex items-center gap-3">
                  <span className="w-5 text-right text-xs tabular-nums text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{t.name}</span>
                  <span className="text-xs tabular-nums text-muted">{formatNumber(t.games)} parties · {formatNumber(t.players)} j.</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
      <p className="text-xs text-muted">
        Les parties des invités ne sont comptées que tant qu&apos;elles restent en base. Les visites de pages ne sont pas encore suivies.
      </p>
    </div>
  );
}
