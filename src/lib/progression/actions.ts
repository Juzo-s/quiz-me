"use server";

import { revalidatePath } from "next/cache";
import { getUserId } from "@/lib/auth/session";
import * as progression from "./service";

/**
 * Mission and cosmetic Server Actions. Each one re-reads the session: the
 * browser only names what it wants; the server checks it is earned or owned.
 */

export interface ActionResult {
  ok: boolean;
  message: string;
}

const NOT_SIGNED_IN: ActionResult = { ok: false, message: "Connecte-toi pour récupérer tes récompenses." };

function refresh() {
  revalidatePath("/missions");
  revalidatePath("/profile");
  revalidatePath("/", "layout");
}

export async function claimRewardAction(ref: string): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId || !progression.progressionEnabled()) return NOT_SIGNED_IN;
  if (typeof ref !== "string" || ref.length > 120) return { ok: false, message: "Récompense inconnue." };
  const r = await progression.claimReward(userId, ref);
  refresh();
  return r.ok ? { ok: true, message: r.qp ? `+${r.qp} QP` : "Récompense récupérée" } : { ok: false, message: "Récompense déjà récupérée ou pas encore gagnée." };
}

export async function claimAllAction(): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId || !progression.progressionEnabled()) return NOT_SIGNED_IN;
  const r = await progression.claimAll(userId);
  refresh();
  return r.count ? { ok: true, message: `${r.count} récompense${r.count > 1 ? "s" : ""} · +${r.qp} QP` } : { ok: false, message: "Rien à récupérer pour l'instant." };
}

export async function rerollMissionAction(slot: number): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId || !progression.progressionEnabled()) return NOT_SIGNED_IN;
  if (!Number.isInteger(slot) || slot < 0 || slot > 2) return { ok: false, message: "Mission inconnue." };
  const ok = await progression.rerollMission(userId, slot);
  refresh();
  return ok ? { ok: true, message: "Mission remplacée" } : { ok: false, message: "Relance déjà utilisée aujourd'hui." };
}

export async function equipAction(kind: "frame" | "title", id: string | null): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId || !progression.progressionEnabled()) return NOT_SIGNED_IN;
  if (kind !== "frame" && kind !== "title") return { ok: false, message: "Choix invalide." };
  if (id !== null && (typeof id !== "string" || id.length > 120)) return { ok: false, message: "Choix invalide." };
  const ok = await progression.equipCosmetic(userId, kind, id);
  refresh();
  return ok ? { ok: true, message: "Profil mis à jour" } : { ok: false, message: "Tu ne possèdes pas encore cet objet." };
}
