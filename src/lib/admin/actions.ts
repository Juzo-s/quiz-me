"use server";

import { revalidatePath } from "next/cache";
import { mayDo, type AdminAction } from "./permissions";
import * as admin from "./service.server";

/**
 * Admin Server Actions. Each one re-reads the session and the caller's roles
 * on the server; the browser only names the player and the change.
 */

export interface AdminResult {
  ok: boolean;
  message: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function run(action: AdminAction, userId: unknown, fn: (staff: admin.Staff, userId: string) => Promise<string>): Promise<AdminResult> {
  const staff = await admin.getStaff();
  if (!staff || !mayDo(staff.roles, action)) return { ok: false, message: "Accès refusé." };
  if (typeof userId !== "string" || !UUID.test(userId)) return { ok: false, message: "Joueur inconnu." };
  try {
    const message = await fn(staff, userId);
    revalidatePath("/admin", "layout");
    return { ok: true, message };
  } catch (err) {
    if (err instanceof admin.AdminError) return { ok: false, message: err.message };
    console.error(`admin ${action}`, err);
    return { ok: false, message: "Erreur serveur. La migration admin a-t-elle été lancée ?" };
  }
}

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.slice(0, max) : "");

export async function renameAction(userId: string, username: string): Promise<AdminResult> {
  return run("rename", userId, async (s, id) => `Pseudo changé en ${await admin.renamePlayer(s, id, text(username, 40))}`);
}

export async function banAction(userId: string, durationId: string | null, reason: string): Promise<AdminResult> {
  return run("ban", userId, async (s, id) => {
    await admin.setBan(s, id, durationId === null ? null : text(durationId, 10), text(reason));
    return durationId === null ? "Bannissement levé" : "Joueur banni";
  });
}

export async function muteAction(userId: string, durationId: string | null, reason: string): Promise<AdminResult> {
  return run("mute", userId, async (s, id) => {
    await admin.setMute(s, id, durationId === null ? null : text(durationId, 10), text(reason));
    return durationId === null ? "Sourdine levée" : "Joueur en sourdine";
  });
}

export async function adjustQpAction(userId: string, amount: number, reason: string): Promise<AdminResult> {
  return run("adjust_qp", userId, async (s, id) => {
    const balance = await admin.adjustQp(s, id, Number(amount), text(reason));
    return `Nouveau solde : ${balance.toLocaleString("fr-FR")} QP`;
  });
}

export async function setThemeLevelAction(userId: string, themeId: string, level: number): Promise<AdminResult> {
  return run("set_theme_level", userId, async (s, id) => {
    await admin.setThemeLevel(s, id, text(themeId, 100), Number(level));
    return `Niveau ${level} appliqué`;
  });
}

export async function grantMasteryAction(userId: string, themeId: string, tierId: string): Promise<AdminResult> {
  return run("grant_mastery", userId, async (s, id) =>
    (await admin.grantMastery(s, id, text(themeId, 100), text(tierId, 20))) ? "Palier donné" : "Ce joueur a déjà ce palier",
  );
}

export async function grantFrameAction(userId: string, frameId: string): Promise<AdminResult> {
  return run("grant_frame", userId, async (s, id) => {
    await admin.grantFrame(s, id, text(frameId, 80));
    return "Cadre donné";
  });
}

export async function revokeFrameAction(userId: string, frameId: string): Promise<AdminResult> {
  return run("revoke_frame", userId, async (s, id) => {
    await admin.revokeFrame(s, id, text(frameId, 80));
    return "Cadre retiré";
  });
}
