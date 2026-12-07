import Link from "next/link";
import { formatDateTime } from "@/lib/admin/format";
import { STATUS_LABEL } from "@/lib/admin/questions";
import type { AdminLogEntry } from "@/lib/admin/service.server";
import type { ContentStatus } from "@/lib/types";

const LABEL: Record<string, string> = {
  rename: "Pseudo modifié",
  ban: "Banni",
  unban: "Bannissement levé",
  mute: "Mis en sourdine",
  unmute: "Sourdine levée",
  adjust_qp: "QP ajustés",
  set_theme_level: "Niveau de thème",
  grant_mastery: "Palier donné",
  grant_frame: "Cadre donné",
  revoke_frame: "Cadre retiré",
  question_create: "Question créée",
  question_update: "Question modifiée",
  question_status: "Statut de questions",
  question_import: "Questions importées",
};

function describe(e: AdminLogEntry): string {
  const d = e.details;
  switch (e.action) {
    case "rename": return `${d.from ?? "?"} → ${d.to}`;
    case "adjust_qp": return `${Number(d.amount) > 0 ? "+" : ""}${d.amount} QP${d.reason ? ` · ${d.reason}` : ""}`;
    case "set_theme_level": return `${d.theme} : niveau ${d.from} → ${d.to}`;
    case "grant_mastery": return `${d.tier} de ${d.theme}`;
    case "grant_frame":
    case "revoke_frame": return String(d.frame);
    case "ban":
    case "mute": return d.reason ? String(d.reason) : "";
    case "question_create":
    case "question_update": return `${d.theme} · ${d.prompt ?? ""}`;
    case "question_status": return `${d.count} → ${STATUS_LABEL[d.status as ContentStatus] ?? d.status}${d.theme ? ` · ${d.theme}` : ""}`;
    case "question_import": return `${d.count} dans ${d.theme}${Number(d.rejected) ? ` · ${d.rejected} refusées` : ""}`;
    default: return "";
  }
}

export function AdminLog({ entries, showTarget = true }: { entries: AdminLogEntry[]; showTarget?: boolean }) {
  if (entries.length === 0) return <p className="text-[13px] text-muted">Aucune action pour l&apos;instant.</p>;
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface text-[13px]">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-4 py-2.5">
          <span className="text-xs tabular-nums text-muted">{formatDateTime(e.createdAt)}</span>
          <span className="font-medium">{LABEL[e.action] ?? e.action}</span>
          {showTarget && e.target && (
            <Link href={`/admin/players?id=${e.target.id}`} className="text-primary hover:underline">{e.target.username}</Link>
          )}
          <span className="min-w-0 flex-1 truncate text-muted">{describe(e)}</span>
          <span className="text-xs text-muted">par {e.admin ?? "?"}</span>
        </li>
      ))}
    </ul>
  );
}
