import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AdminLog } from "@/components/admin/admin-log";
import { AccessDenied, AdminHeader, AdminUnavailable } from "@/components/admin/admin-shell";
import { BanPanel, FramesPanel, MutePanel, QpPanel, RenamePanel, ThemeLevelPanel } from "@/components/admin/player-actions";
import { PlayerList, PlayerSearch } from "@/components/admin/player-list";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/admin/format";
import { mayActOn, mayDo, type AdminAction } from "@/lib/admin/permissions";
import type { Staff } from "@/lib/admin/service.server";
import { ROLE_LABEL } from "@/lib/auth/roles";
import { accountsEnabled } from "@/lib/auth/session";
import { frameSrc } from "@/lib/progression/cosmetics";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Administration · Joueurs", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function PlayersPage({ searchParams }: PageProps<"/admin/players">) {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <PlayersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PlayersContent({ searchParams }: { searchParams: PageProps<"/admin/players">["searchParams"] }) {
  if (!accountsEnabled()) return <AccessDenied />;
  const admin = await import("@/lib/admin/service.server");
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, "view_players")) return <AccessDenied />;
  const sp = await searchParams;
  const id = typeof sp.id === "string" && UUID.test(sp.id) ? sp.id : null;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 30) : "";

  if (id) return <PlayerView staff={staff} id={id} />;
  let players;
  try {
    players = await admin.searchPlayers(q);
  } catch (err) {
    console.error("admin players", err);
    return <Unavailable staff={staff} />;
  }
  return (
    <>
      <AdminHeader active="/admin/players" roles={staff.roles} />
      <div className="space-y-6">
        <PlayerSearch query={q} />
        <PlayerList players={players} query={q} />
      </div>
    </>
  );
}

function Unavailable({ staff }: { staff: Staff }) {
  return (
    <>
      <AdminHeader active="/admin/players" roles={staff.roles} />
      <AdminUnavailable />
    </>
  );
}

async function PlayerView({ staff, id }: { staff: Staff; id: string }) {
  const admin = await import("@/lib/admin/service.server");
  let data;
  try {
    data = await Promise.all([admin.getPlayerDetail(id), admin.frameCatalogue(), admin.listAdminActions(id)]);
  } catch (err) {
    console.error("admin player", err);
    return <Unavailable staff={staff} />;
  }
  const [player, frames, log] = data;
  if (!player) {
    return (
      <>
        <AdminHeader active="/admin/players" roles={staff.roles} />
        <p className="text-sm text-muted">Joueur introuvable.</p>
      </>
    );
  }
  const allowed = (a: AdminAction) => mayActOn(staff, { id: player.id, roles: player.roles }, a);
  const staffRoles = player.roles.filter((r) => r !== "player");

  return (
    <>
      <AdminHeader active="/admin/players" roles={staff.roles} />
      <Link href="/admin/players" className="mb-4 inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ArrowLeft className="size-3.5" /> Joueurs
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-4">
        <Avatar name={player.username} hue={player.avatarHue} size="lg" frameSrc={player.equippedFrame ? frameSrc(player.equippedFrame) : null} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold">{player.username}</h2>
            {staffRoles.map((r) => <Badge key={r} variant="primary">{ROLE_LABEL[r]}</Badge>)}
            {player.restriction.banned && <Badge variant="error">Banni</Badge>}
            {player.restriction.muted && <Badge variant="outline">Sourdine</Badge>}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted">
            {player.email ?? "e-mail inconnu"} · {player.countryCode} · inscrit le {formatDateTime(player.createdAt)}
            {player.lastSignInAt && <> · dernière connexion le {formatDateTime(player.lastSignInAt)}</>}
          </p>
        </div>
        <dl className="grid grid-cols-4 gap-4 text-center text-xs">
          <div><dt className="text-muted">Niveau</dt><dd className="text-base font-semibold tabular-nums">{player.stats.level}</dd></div>
          <div><dt className="text-muted">Parties</dt><dd className="text-base font-semibold tabular-nums">{formatNumber(player.stats.games)}</dd></div>
          <div><dt className="text-muted">Réussite</dt><dd className="text-base font-semibold tabular-nums">{player.stats.answered ? Math.round((player.stats.correct / player.stats.answered) * 100) : 0} %</dd></div>
          <div><dt className="text-muted">QP</dt><dd className="text-base font-semibold tabular-nums text-legendary">{formatNumber(player.qp)}</dd></div>
        </dl>
      </div>

      {player.id === staff.id && (
        <p className="mb-4 text-[13px] text-muted">C&apos;est ton compte : tu ne peux pas te bannir, te mettre en sourdine ni te renommer d&apos;ici.</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <QpPanel player={player} allowed={allowed("adjust_qp")} />
        <RenamePanel player={player} allowed={allowed("rename")} />
        <BanPanel player={player} allowed={allowed("ban")} />
        <MutePanel player={player} allowed={allowed("mute")} />
        <div className="lg:col-span-2"><ThemeLevelPanel player={player} allowed={allowed("set_theme_level")} /></div>
        <div className="lg:col-span-2"><FramesPanel player={player} frames={frames} allowed={allowed("grant_frame")} /></div>
      </div>

      <section className="mt-8 space-y-3" aria-labelledby="plog">
        <h2 id="plog" className="text-base font-semibold">Historique admin de ce joueur</h2>
        <AdminLog entries={log} showTarget={false} />
      </section>
    </>
  );
}
