"use client";

import { useState, useTransition } from "react";
import { Ban, Check, Coins, Frame, Loader2, Medal, PenLine, TrendingUp, VolumeX, X } from "lucide-react";
import { FrameImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adjustQpAction, banAction, grantFrameAction, grantMasteryAction, muteAction, renameAction,
  revokeFrameAction, setThemeLevelAction, type AdminResult,
} from "@/lib/admin/actions";
import { ADMIN_CONFIG, SANCTION_DURATIONS } from "@/lib/admin/config";
import { formatSanctionEnd } from "@/lib/admin/format";
import type { FrameOption, PlayerDetail } from "@/lib/admin/service.server";
import { cn } from "@/lib/utils";

const select =
  "h-9 rounded-md border border-border bg-surface-sunken px-2 text-sm text-fg focus-visible:border-primary focus-visible:outline-none";

function useAdmin() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);
  const run = (fn: () => Promise<AdminResult>) =>
    start(async () => {
      try {
        setResult(await fn());
      } catch {
        setResult({ ok: false, message: "Erreur, réessaie." });
      }
    });
  return { pending, result, run };
}

function Feedback({ result }: { result: AdminResult | null }) {
  if (!result) return null;
  return (
    <p role="status" className={cn("flex items-center gap-1 text-[13px]", result.ok ? "text-success" : "text-error")}>
      {result.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />} {result.message}
    </p>
  );
}

function Panel({ icon: Icon, title, note, children }: { icon: typeof Ban; title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-lg border border-border bg-surface p-4">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-muted" /> {title}</h3>
        {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Pending({ pending }: { pending: boolean }) {
  return pending ? <Loader2 className="animate-spin" /> : null;
}

export function RenamePanel({ player, allowed }: { player: PlayerDetail; allowed: boolean }) {
  const { pending, result, run } = useAdmin();
  const [name, setName] = useState(player.username);
  return (
    <Panel icon={PenLine} title="Pseudo" note="3 à 20 caractères : lettres sans accent, chiffres et _.">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => renameAction(player.id, name)); }}>
        <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} aria-label="Nouveau pseudo" disabled={!allowed} />
        <Button type="submit" variant="secondary" disabled={!allowed || pending || name.trim() === player.username}>
          <Pending pending={pending} /> Renommer
        </Button>
      </form>
      <Feedback result={result} />
    </Panel>
  );
}

function SanctionPanel({
  kind, player, allowed,
}: { kind: "ban" | "mute"; player: PlayerDetail; allowed: boolean }) {
  const { pending, result, run } = useAdmin();
  const [duration, setDuration] = useState("24h");
  const [reason, setReason] = useState("");
  const current = kind === "ban" ? player.restriction.banned : player.restriction.muted;
  const action = kind === "ban" ? banAction : muteAction;
  return (
    <Panel
      icon={kind === "ban" ? Ban : VolumeX}
      title={kind === "ban" ? "Bannissement" : "Sourdine"}
      note={kind === "ban"
        ? "Bloque la connexion, les parties avec ce compte et les récompenses."
        : "Empêchera d'écrire dans le chat et les messages, qui arrivent en phase 7."}
    >
      {current ? (
        <div className="space-y-2">
          <p className="text-[13px]">
            <span className={kind === "ban" ? "font-medium text-error" : "font-medium"}>
              {kind === "ban" ? "Banni" : "En sourdine"} {formatSanctionEnd(current.until)}
            </span>
            {current.reason && <span className="text-muted"> · {current.reason}</span>}
          </p>
          <Button variant="secondary" size="sm" disabled={!allowed || pending} onClick={() => run(() => action(player.id, null, ""))}>
            <Pending pending={pending} /> {kind === "ban" ? "Lever le bannissement" : "Lever la sourdine"}
          </Button>
        </div>
      ) : (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (kind === "ban" && !window.confirm(`Bannir ${player.username} ?`)) return;
            run(() => action(player.id, duration, reason));
          }}
        >
          <div className="flex flex-wrap gap-2">
            <select value={duration} onChange={(e) => setDuration(e.target.value)} className={select} aria-label="Durée" disabled={!allowed}>
              {SANCTION_DURATIONS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Raison (visible par le joueur)"
              maxLength={ADMIN_CONFIG.reasonMax}
              className="min-w-40 flex-1"
              aria-label="Raison"
              disabled={!allowed}
            />
          </div>
          <Button type="submit" variant={kind === "ban" ? "danger" : "secondary"} size="sm" disabled={!allowed || pending}>
            <Pending pending={pending} /> {kind === "ban" ? "Bannir" : "Mettre en sourdine"}
          </Button>
        </form>
      )}
      <Feedback result={result} />
    </Panel>
  );
}

export const BanPanel = (p: { player: PlayerDetail; allowed: boolean }) => <SanctionPanel kind="ban" {...p} />;
export const MutePanel = (p: { player: PlayerDetail; allowed: boolean }) => <SanctionPanel kind="mute" {...p} />;

export function QpPanel({ player, allowed }: { player: PlayerDetail; allowed: boolean }) {
  const { pending, result, run } = useAdmin();
  const [amount, setAmount] = useState("100");
  const [reason, setReason] = useState("");
  const n = Number(amount);
  const valid = Number.isInteger(n) && n !== 0 && Math.abs(n) <= ADMIN_CONFIG.maxQpPerAction;
  return (
    <Panel icon={Coins} title="Quiz Points" note={`Solde : ${player.qp.toLocaleString("fr-FR")} QP. Un montant négatif retire des QP.`}>
      <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (valid) run(() => adjustQpAction(player.id, n, reason)); }}>
        <div className="flex flex-wrap gap-2">
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-28" aria-label="Montant" step={1} disabled={!allowed} />
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Raison (journal)" maxLength={ADMIN_CONFIG.reasonMax} className="min-w-40 flex-1" aria-label="Raison" disabled={!allowed} />
        </div>
        <Button type="submit" size="sm" variant={n < 0 ? "secondary" : "legendary"} disabled={!allowed || pending || !valid}>
          <Pending pending={pending} /> {n < 0 ? `Retirer ${Math.abs(n) || ""} QP` : `Donner ${n || ""} QP`}
        </Button>
      </form>
      <Feedback result={result} />
    </Panel>
  );
}

export function ThemeLevelPanel({ player, allowed }: { player: PlayerDetail; allowed: boolean }) {
  const level = useAdmin();
  const tier = useAdmin();
  const [themeId, setThemeId] = useState(player.themes.find((t) => t.games > 0)?.themeId ?? player.themes[0]?.themeId ?? "");
  const theme = player.themes.find((t) => t.themeId === themeId);
  const [target, setTarget] = useState("");
  const [tierId, setTierId] = useState("");
  const n = Number(target);
  const validLevel = Number.isInteger(n) && n >= 1 && n <= ADMIN_CONFIG.maxThemeLevel;
  return (
    <Panel icon={TrendingUp} title="Niveaux et paliers de thème" note="Le niveau règle l'XP du thème. Un palier donne sa récompense normale (QP, titre, cadre du thème pour Expert).">
      <select value={themeId} onChange={(e) => { setThemeId(e.target.value); setTarget(""); setTierId(""); }} className={cn(select, "w-full")} aria-label="Thème" disabled={!allowed}>
        {player.themes.map((t) => (
          <option key={t.themeId} value={t.themeId}>{t.name} · niv. {t.level}{t.games ? ` · ${t.games} parties` : ""}</option>
        ))}
      </select>
      {theme && (
        <div className="grid gap-3 sm:grid-cols-2">
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (validLevel) level.run(() => setThemeLevelAction(player.id, themeId, n)); }}>
            <p className="text-xs text-muted">Niveau actuel : {theme.level}</p>
            <div className="flex gap-2">
              <Input type="number" min={1} max={ADMIN_CONFIG.maxThemeLevel} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Niveau" className="w-24" aria-label="Nouveau niveau" disabled={!allowed} />
              <Button type="submit" size="sm" variant="secondary" className="h-9" disabled={!allowed || level.pending || !validLevel}>
                <Pending pending={level.pending} /> Appliquer
              </Button>
            </div>
            <Feedback result={level.result} />
          </form>
          <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); if (tierId) tier.run(() => grantMasteryAction(player.id, themeId, tierId)); }}>
            <p className="text-xs text-muted">
              Paliers : {theme.tiers.filter((t) => t.owned).map((t) => t.name).join(", ") || "aucun"}
            </p>
            <div className="flex gap-2">
              <select value={tierId} onChange={(e) => setTierId(e.target.value)} className={cn(select, "flex-1")} aria-label="Palier" disabled={!allowed}>
                <option value="">Palier…</option>
                {theme.tiers.filter((t) => !t.owned).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <Button type="submit" size="sm" variant="secondary" className="h-9" disabled={!allowed || tier.pending || !tierId}>
                <Pending pending={tier.pending} /> <Medal /> Donner
              </Button>
            </div>
            <Feedback result={tier.result} />
          </form>
        </div>
      )}
    </Panel>
  );
}

export function FramesPanel({ player, frames, allowed }: { player: PlayerDetail; frames: FrameOption[]; allowed: boolean }) {
  const { pending, result, run } = useAdmin();
  const owned = new Set(player.frames);
  return (
    <Panel icon={Frame} title="Cadres de profil" note={`${owned.size} cadre${owned.size > 1 ? "s" : ""} possédé${owned.size > 1 ? "s" : ""}. Clique pour donner ou retirer.`}>
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {frames.map((f) => {
          const has = owned.has(f.id);
          return (
            <li key={f.id}>
              <button
                type="button"
                disabled={!allowed || pending}
                onClick={() => {
                  if (has && !window.confirm(`Retirer le cadre ${f.label} à ${player.username} ?`)) return;
                  run(() => (has ? revokeFrameAction(player.id, f.id) : grantFrameAction(player.id, f.id)));
                }}
                aria-pressed={has}
                aria-label={`${f.label} : ${has ? "possédé, retirer" : "donner"}`}
                className={cn(
                  "flex w-full cursor-pointer flex-col items-center rounded-md border p-1.5 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60",
                  has ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-hover",
                )}
              >
                <FrameImage src={f.src} className="size-12" muted={!has} />
                <span className="mt-1 line-clamp-1 text-[11px] text-muted">{f.label}</span>
                {player.equippedFrame === f.id && <span className="text-[10px] text-primary">Équipé</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <Feedback result={result} />
    </Panel>
  );
}
