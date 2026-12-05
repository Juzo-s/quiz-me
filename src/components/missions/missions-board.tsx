import Link from "next/link";
import { CalendarDays, Check, Coins, Flame, Lock, Snowflake, Sparkles, Target, Trophy } from "lucide-react";
import { FrameImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress";
import { frameSrc, titleLabel } from "@/lib/progression/cosmetics";
import type { AchievementView, MasteryView, ProgressView, RewardItem } from "@/lib/progression/missions";
import { STREAK_BONUS_QP } from "@/lib/progression/missions-config";
import { cn, formatNumber } from "@/lib/utils";
import { ClaimAllButton, ClaimButton, RerollButton } from "./claim-controls";

const DIFFICULTY = { easy: "Facile", medium: "Moyenne", hard: "Difficile" } as const;

function Reward({ item, className }: { item: RewardItem; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-[13px] font-medium tabular-nums text-legendary", className)}>
      <Coins className="size-3.5" /> {formatNumber(item.qp)}
      {item.xp > 0 && <span className="text-primary">· {item.xp} XP</span>}
    </span>
  );
}

function Status({ item }: { item: RewardItem }) {
  if (item.status === "claimable") return <ClaimButton refId={item.ref} />;
  if (item.status === "claimed") {
    return (
      <span className="inline-flex h-8 items-center gap-1 text-[13px] text-success">
        <Check className="size-3.5" /> Récupéré
      </span>
    );
  }
  return <Reward item={item} />;
}

function MissionRow({ item, extra, children }: { item: RewardItem; extra?: React.ReactNode; children?: React.ReactNode }) {
  const done = item.status !== "progress";
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("text-sm font-medium", item.status === "claimed" && "text-muted")}>{item.title}</p>
          {extra}
        </div>
        <div className="mt-2 flex items-center gap-3">
          <ProgressBar value={item.value / item.target} className="max-w-60" barClassName={done ? "bg-success" : undefined} label={item.title} />
          <span className="shrink-0 text-xs tabular-nums text-muted">
            {formatNumber(item.value)} / {formatNumber(item.target)}
          </span>
        </div>
      </div>
      {children}
      <Status item={item} />
    </li>
  );
}

function ChestRow({ item, note }: { item: RewardItem; note: string }) {
  return (
    <div className={cn("flex items-center gap-3 border-t border-border px-4 py-3", item.status === "claimable" && "bg-legendary-soft")}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-legendary-soft text-legendary">
        <Sparkles className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{item.title}</p>
        <p className="text-xs text-muted">
          {item.value}/{item.target} missions · {note}
        </p>
      </div>
      <Status item={item} />
    </div>
  );
}

function Section({ id, icon: Icon, title, aside, children }: { id: string; icon: typeof Target; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="flex items-center gap-2 text-base font-semibold">
          <Icon className="size-4 text-primary" /> {title}
        </h2>
        {aside && <span className="text-xs text-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function MissionsBoard({ view, balance }: { view: ProgressView; balance: number }) {
  const streak = view.streak;
  const nextBonus = STREAK_BONUS_QP[streak.current % STREAK_BONUS_QP.length];
  const playedToday = streak.last === view.date;
  const weekEnd = new Date(Date.parse(`${view.weekKey}T00:00:00Z`) + 6 * 86_400_000);
  const weekEndLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(weekEnd);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Missions</h1>
          <p className="mt-1 text-sm text-muted">Joue, termine tes missions et débloque des cadres de profil.</p>
        </div>
        <ClaimAllButton count={view.claimable} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted"><Flame className="size-3.5 text-legendary" /> Série</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {streak.current} jour{streak.current > 1 ? "s" : ""}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {playedToday ? `Bonus du jour récupéré · record ${streak.best}` : `Joue aujourd'hui : +${nextBonus} QP`}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted"><Snowflake className="size-3.5 text-primary" /> Gels de série</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{streak.freezes} / 2</p>
          <p className="mt-0.5 text-xs text-muted">Un jour manqué est pardonné. +1 tous les 7 jours.</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted"><Coins className="size-3.5 text-legendary" /> Quiz Points</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatNumber(balance)}</p>
          <p className="mt-0.5 text-xs text-muted">Cosmétiques uniquement, jamais d&apos;avantage en partie.</p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        <Section id="daily" icon={Target} title="Aujourd'hui" aside="Nouvelles missions à minuit (heure de Paris)">
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <ul className="divide-y divide-border">
              {view.daily.items.map((item) => (
                <MissionRow key={item.ref} item={item} extra={<Badge variant="outline">{DIFFICULTY[item.difficulty]}</Badge>}>
                  {item.canReroll && <RerollButton slot={item.slot} />}
                </MissionRow>
              ))}
            </ul>
            <ChestRow item={view.daily.chest} note={`+${view.daily.chest.qp} QP et +${view.daily.chest.xp} XP`} />
          </div>
          {view.daily.rerollsLeft > 0 && (
            <p className="text-xs text-muted">Une mission ne te plaît pas ? Tu peux en changer une par jour.</p>
          )}
        </Section>

        <Section id="weekly" icon={CalendarDays} title="Cette semaine" aside={`Jusqu'au ${weekEndLabel} inclus`}>
          <div className="overflow-hidden rounded-lg border border-border bg-surface">
            <ul className="divide-y divide-border">
              {view.weekly.items.map((item) => <MissionRow key={item.ref} item={item} />)}
            </ul>
            <ChestRow
              item={view.weekly.chest}
              note={`+${view.weekly.chest.qp} QP et le titre « ${titleLabel(view.weekly.chest.cosmetics[0].slice(6))} »`}
            />
          </div>
        </Section>
      </div>

      <Section id="mastery" icon={Trophy} title="Maîtrise des thèmes" aside="Initié → Connaisseur → Expert (cadre du thème) → Maître">
        {view.mastery.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {view.mastery.map((m) => <MasteryCard key={m.themeId} m={m} />)}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted">
            Termine une partie pour commencer à maîtriser un thème.{" "}
            <Link href="/explore" className="text-primary hover:underline">Choisir un thème</Link>
          </p>
        )}
      </Section>

      <Section id="achievements" icon={Sparkles} title="Succès et cadres" aside="Chaque cercle débloque son cadre et un titre">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {view.achievements.map((a) => <AchievementCard key={a.id} a={a} />)}
        </ul>
      </Section>
    </div>
  );
}

function MasteryCard({ m }: { m: MasteryView }) {
  const next = m.tiers.find((t) => t.status === "progress");
  const claimable = m.tiers.filter((t) => t.status === "claimable");
  const frameTier = m.tiers.find((t) => t.cosmetics.some((c) => c.startsWith("frame:")));
  const frame = frameTier ? frameSrc(frameTier.cosmetics.find((c) => c.startsWith("frame:"))!.slice(6)) : null;
  return (
    <li className="flex gap-3 rounded-lg border border-border bg-surface p-4">
      {frame && <FrameImage src={frame} className="size-14 shrink-0" muted={frameTier!.status === "progress"} />}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href={`/quiz/${m.slug}`} className="text-sm font-semibold hover:underline">{m.name}</Link>
          <span className="text-xs text-muted tabular-nums">
            {m.total ? `${m.distinct} / ${m.total} questions réussies` : `${m.games} parties`}
          </span>
        </div>
        <div className="flex flex-wrap gap-1">
          {m.tiers.map((t) => (
            <Badge key={t.ref} variant={t.status === "progress" ? "outline" : t.status === "claimed" ? "success" : "legendary"}>
              {t.status === "progress" ? <Lock /> : <Check />} {t.title.split(" de ")[0]}
            </Badge>
          ))}
        </div>
        {next && (
          <div className="space-y-1">
            <p className="text-xs text-muted">
              Prochain palier : <span className="font-medium text-fg">{next.title}</span> · +{next.qp} QP
              {next.cosmetics.some((c) => c.startsWith("frame:")) && " et le cadre"}
            </p>
            {next.requirements.map((r) => (
              <div key={r.label} className="flex items-center gap-2">
                <ProgressBar value={r.value / r.target} className="flex-1" label={`${next.title} : ${r.label}`} />
                <span className="w-40 shrink-0 text-right text-[11px] tabular-nums text-muted">
                  {formatNumber(Math.min(r.value, r.target))}/{formatNumber(r.target)} {r.label}
                </span>
              </div>
            ))}
          </div>
        )}
        {claimable.map((t) => (
          <div key={t.ref} className="flex items-center justify-between gap-2 rounded-md bg-legendary-soft px-2 py-1.5">
            <span className="text-[13px] font-medium">{t.title}</span>
            <ClaimButton refId={t.ref} />
          </div>
        ))}
      </div>
    </li>
  );
}

function AchievementCard({ a }: { a: AchievementView }) {
  const src = frameSrc(a.frame);
  const claimable = a.tiers.find((t) => t.status === "claimable");
  const next = a.tiers.find((t) => t.status === "progress");
  return (
    <li className={cn("flex flex-col items-center rounded-lg border border-border bg-surface p-3 text-center", a.unavailable && "opacity-70")}>
      {src && <FrameImage src={src} className="size-20" muted={!a.completed} />}
      <p className="mt-1 text-sm font-semibold">{a.name}</p>
      <p className="mt-0.5 min-h-8 text-[11px] leading-4 text-muted">{a.description}</p>
      <div className="mt-2 w-full">
        {a.unavailable ? (
          <Badge variant="outline" className="mx-auto"><Lock /> {a.unavailable}</Badge>
        ) : claimable ? (
          <ClaimButton refId={claimable.ref} className="w-full items-center" />
        ) : next ? (
          <div className="space-y-1">
            <ProgressBar value={next.value / next.target} label={a.name} />
            <p className="text-[11px] tabular-nums text-muted">
              {formatNumber(next.value)} / {formatNumber(next.target)} · +{formatNumber(next.qp)} QP
            </p>
          </div>
        ) : (
          <Badge variant="success" className="mx-auto"><Check /> Débloqué</Badge>
        )}
      </div>
    </li>
  );
}
