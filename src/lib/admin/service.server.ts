import "server-only";
import { getAccount } from "@/lib/auth/session";
import { isRole, type Role } from "@/lib/auth/roles";
import { validateUsername } from "@/lib/auth/validation";
import { listThemes } from "@/lib/data";
import { levelFromXp, totalXpForLevel } from "@/lib/progression/config";
import { frameLabel, frameSrc, THEME_FRAME_SLUGS, themeFrameId } from "@/lib/progression/cosmetics";
import { ACHIEVEMENTS, MASTERY_TIERS, type MasteryTierId } from "@/lib/progression/missions-config";
import * as progressionStore from "@/lib/progression/store.db";
import { getAdminClient } from "@/lib/supabase/server";
import { ADMIN_CONFIG, isPermanent, sanctionUntil } from "./config";
import { isStaff, mayActOn, type AdminAction } from "./permissions";
import { toRestriction, type Restriction } from "./restrictions.server";

/**
 * Admin panel: reads and writes on players. Every mutation takes the acting
 * staff member (already resolved from the session), re-checks the rules in
 * `permissions.ts` and writes one line to `admin_actions`.
 */

export interface Staff {
  id: string;
  username: string;
  roles: Role[];
}

/** The signed-in staff member, or null (not signed in, or a plain player). */
export async function getStaff(): Promise<Staff | null> {
  const account = await getAccount();
  if (account.status !== "signed_in" || !isStaff(account.roles)) return null;
  return { id: account.userId, username: account.profile.username, roles: account.roles };
}

export class AdminError extends Error {}

const db = () => getAdminClient();

async function rolesOf(userId: string): Promise<Role[]> {
  const { data, error } = await db().from("user_roles").select("role").eq("user_id", userId);
  if (error) throw new Error(`user_roles: ${error.message}`);
  return (data ?? []).map((r) => r.role as string).filter(isRole);
}

async function authorize(staff: Staff, targetId: string, action: AdminAction): Promise<void> {
  const { data, error } = await db().from("profiles").select("id").eq("id", targetId).maybeSingle();
  if (error) throw new Error(`profiles: ${error.message}`);
  if (!data) throw new AdminError("Joueur introuvable.");
  const targetRoles = await rolesOf(targetId);
  if (!mayActOn(staff, { id: targetId, roles: targetRoles }, action)) {
    throw new AdminError("Tu n'as pas le droit de faire cette action sur ce compte.");
  }
}

async function log(staff: Staff, targetId: string | null, action: string, details: Record<string, unknown>) {
  const { error } = await db().from("admin_actions").insert({ admin_id: staff.id, target_id: targetId, action, details });
  if (error) throw new Error(`admin_actions: ${error.message}`);
}

/* ------------------------------------------------------------------ */
/* Reads                                                                */
/* ------------------------------------------------------------------ */

export interface PlayerRow {
  id: string;
  username: string;
  countryCode: string;
  avatarHue: number;
  createdAt: string;
  qp: number;
  restriction: Restriction;
}

/** Players whose pseudo contains `query` (or the latest sign-ups if empty). */
export async function searchPlayers(query: string): Promise<PlayerRow[]> {
  const q = query.trim().slice(0, 30).replace(/[\\%_]/g, (c) => `\\${c}`);
  let req = db().from("profiles").select("id, username, country_code, avatar_hue, created_at");
  if (q) req = req.ilike("username", `%${q}%`).order("username");
  else req = req.order("created_at", { ascending: false });
  const { data, error } = await req.limit(ADMIN_CONFIG.searchLimit);
  if (error) throw new Error(`profiles: ${error.message}`);
  const ids = data.map((p) => p.id as string);
  if (!ids.length) return [];
  const [wallets, restrictions] = await Promise.all([
    db().from("user_wallets").select("user_id, balance").in("user_id", ids),
    db().from("user_restrictions").select("user_id, banned_until, ban_reason, muted_until, mute_reason").in("user_id", ids),
  ]);
  const qp = new Map((wallets.data ?? []).map((w) => [w.user_id as string, Number(w.balance)]));
  const rs = new Map((restrictions.data ?? []).map((r) => [r.user_id as string, r]));
  return data.map((p) => ({
    id: p.id,
    username: p.username,
    countryCode: p.country_code,
    avatarHue: p.avatar_hue,
    createdAt: p.created_at,
    qp: qp.get(p.id) ?? 0,
    restriction: toRestriction(rs.get(p.id) ?? null),
  }));
}

export interface FrameOption {
  id: string;
  label: string;
  src: string;
}

/** Every frame that exists, for the "give a frame" picker. */
export async function frameCatalogue(): Promise<FrameOption[]> {
  const themes = await listThemes();
  const bySlug = (slug: string) => themes.find((t) => t.slug === slug)?.name;
  const ids = [
    ...new Set(ACHIEVEMENTS.flatMap((a) => a.tiers.map((t) => t.frame).filter((f): f is string => !!f))),
    ...THEME_FRAME_SLUGS.map(themeFrameId),
  ];
  return ids
    .map((id) => ({ id, label: frameLabel(id, bySlug), src: frameSrc(id) }))
    .filter((f): f is FrameOption => f.src !== null);
}

export interface AdminLogEntry {
  id: number;
  createdAt: string;
  action: string;
  details: Record<string, unknown>;
  admin: string | null;
  target: { id: string; username: string } | null;
}

export async function listAdminActions(targetId?: string): Promise<AdminLogEntry[]> {
  let req = db().from("admin_actions").select("id, created_at, action, details, admin_id, target_id");
  if (targetId) req = req.eq("target_id", targetId);
  const { data, error } = await req.order("created_at", { ascending: false }).limit(ADMIN_CONFIG.logPageSize);
  if (error) throw new Error(`admin_actions: ${error.message}`);
  const ids = [...new Set(data.flatMap((r) => [r.admin_id, r.target_id]).filter((x): x is string => !!x))];
  const names = new Map<string, string>();
  if (ids.length) {
    const { data: ps } = await db().from("profiles").select("id, username").in("id", ids);
    for (const p of ps ?? []) names.set(p.id, p.username);
  }
  return data.map((r) => ({
    id: r.id,
    createdAt: r.created_at,
    action: r.action,
    details: (r.details ?? {}) as Record<string, unknown>,
    admin: r.admin_id ? names.get(r.admin_id) ?? "compte supprimé" : null,
    target: r.target_id ? { id: r.target_id, username: names.get(r.target_id) ?? "compte supprimé" } : null,
  }));
}

export interface PlayerDetail {
  id: string;
  username: string;
  email: string | null;
  countryCode: string;
  avatarHue: number;
  createdAt: string;
  lastSignInAt: string | null;
  roles: Role[];
  qp: number;
  qpEarned: number;
  restriction: Restriction;
  equippedFrame: string | null;
  frames: string[];
  stats: { games: number; xp: number; level: number; correct: number; answered: number; lastPlayedAt: string | null };
  themes: Array<{
    themeId: string;
    slug: string;
    name: string;
    games: number;
    xp: number;
    level: number;
    tiers: Array<{ id: MasteryTierId; name: string; owned: boolean }>;
  }>;
}

export async function getPlayerDetail(userId: string): Promise<PlayerDetail | null> {
  const c = db();
  const [profile, roles, wallet, restriction, cosmetics, stats, themeStats, ledger, auth, allThemes] = await Promise.all([
    c.from("profiles").select("id, username, country_code, avatar_hue, created_at, equipped_frame").eq("id", userId).maybeSingle(),
    rolesOf(userId),
    c.from("user_wallets").select("balance, lifetime_earned").eq("user_id", userId).maybeSingle(),
    c.from("user_restrictions").select("banned_until, ban_reason, muted_until, mute_reason").eq("user_id", userId).maybeSingle(),
    c.from("user_cosmetics").select("cosmetic_id").eq("user_id", userId),
    c.from("user_statistics").select("games_played, xp, correct_answers, answered_questions, last_played_at").eq("user_id", userId).maybeSingle(),
    c.from("user_theme_statistics").select("theme_id, games_played, xp").eq("user_id", userId),
    c.from("qp_ledger").select("ref").eq("user_id", userId).like("ref", "m:%").limit(2000),
    c.auth.admin.getUserById(userId),
    listThemes(),
  ]);
  if (profile.error) throw new Error(`profiles: ${profile.error.message}`);
  if (!profile.data) return null;
  const p = profile.data;
  const s = stats.data;
  const masteryRefs = new Set((ledger.data ?? []).map((r) => r.ref as string));
  const themeRows = new Map((themeStats.data ?? []).map((t) => [t.theme_id as string, t]));

  return {
    id: p.id,
    username: p.username,
    email: auth.data?.user?.email ?? null,
    countryCode: p.country_code,
    avatarHue: p.avatar_hue,
    createdAt: p.created_at,
    lastSignInAt: auth.data?.user?.last_sign_in_at ?? null,
    roles,
    qp: Number(wallet.data?.balance ?? 0),
    qpEarned: Number(wallet.data?.lifetime_earned ?? 0),
    restriction: toRestriction(restriction.data ?? null),
    equippedFrame: p.equipped_frame ?? null,
    frames: (cosmetics.data ?? []).map((r) => r.cosmetic_id as string).filter((x) => x.startsWith("frame:")).map((x) => x.slice(6)),
    stats: {
      games: s?.games_played ?? 0,
      xp: Number(s?.xp ?? 0),
      level: levelFromXp(Number(s?.xp ?? 0)).level,
      correct: s?.correct_answers ?? 0,
      answered: s?.answered_questions ?? 0,
      lastPlayedAt: s?.last_played_at ?? null,
    },
    themes: allThemes.map((t) => {
      const row = themeRows.get(t.id);
      const xp = Number(row?.xp ?? 0);
      return {
        themeId: t.id,
        slug: t.slug,
        name: t.name,
        games: row?.games_played ?? 0,
        xp,
        level: levelFromXp(xp).level,
        tiers: MASTERY_TIERS.map((tier) => ({ id: tier.id, name: tier.name, owned: masteryRefs.has(`m:${t.id}:${tier.id}`) })),
      };
    }),
  };
}

export interface SiteStats {
  players: number;
  players24h: number;
  players7d: number;
  games: number;
  games24h: number;
  games7d: number;
  started24h: number;
  guestStarted24h: number;
  active24h: number;
  active7d: number;
  answers: number;
  correct: number;
  qpBalance: number;
  qpEarned: number;
  banned: number;
  muted: number;
  themes: number;
  questions: number;
  topThemes: Array<{ themeId: string; name: string; games: number; players: number }>;
  daily: Array<{ date: string; games: number; players: number; signups: number }>;
}

export async function getSiteStats(): Promise<SiteStats> {
  const [{ data, error }, themes] = await Promise.all([db().rpc("admin_site_stats"), listThemes()]);
  if (error) throw new Error(`admin_site_stats: ${error.message}`);
  const r = data as Record<string, unknown>;
  const n = (k: string) => Number(r[k] ?? 0);
  const name = (id: string) => themes.find((t) => t.id === id)?.name ?? id;
  return {
    players: n("players"),
    players24h: n("players_24h"),
    players7d: n("players_7d"),
    games: n("games"),
    games24h: n("games_24h"),
    games7d: n("games_7d"),
    started24h: n("started_24h"),
    guestStarted24h: n("guest_started_24h"),
    active24h: n("active_24h"),
    active7d: n("active_7d"),
    answers: n("answers"),
    correct: n("correct"),
    qpBalance: n("qp_balance"),
    qpEarned: n("qp_earned"),
    banned: n("banned"),
    muted: n("muted"),
    themes: n("themes"),
    questions: n("questions"),
    topThemes: ((r.top_themes_7d ?? []) as Array<{ theme_id: string; games: number; players: number }>).map((t) => ({
      themeId: t.theme_id, name: name(t.theme_id), games: Number(t.games), players: Number(t.players),
    })),
    daily: ((r.daily ?? []) as Array<{ date: string; games: number; players: number; signups: number }>).map((d) => ({
      date: d.date, games: Number(d.games), players: Number(d.players), signups: Number(d.signups),
    })),
  };
}

/* ------------------------------------------------------------------ */
/* Mutations                                                            */
/* ------------------------------------------------------------------ */

const cleanReason = (raw: string) => raw.trim().slice(0, ADMIN_CONFIG.reasonMax) || null;

export async function renamePlayer(staff: Staff, userId: string, raw: string): Promise<string> {
  await authorize(staff, userId, "rename");
  const username = raw.trim();
  const invalid = validateUsername(username);
  if (invalid) throw new AdminError(invalid);
  const { data: before } = await db().from("profiles").select("username").eq("id", userId).maybeSingle();
  const { error } = await db().from("profiles").update({ username }).eq("id", userId);
  if (error) {
    if (error.code === "23505") throw new AdminError("Ce pseudo est déjà pris.");
    throw new Error(`profiles.update: ${error.message}`);
  }
  await log(staff, userId, "rename", { from: before?.username ?? null, to: username });
  return username;
}

async function upsertRestriction(staff: Staff, userId: string, patch: Record<string, string | null>) {
  const { error } = await db()
    .from("user_restrictions")
    .upsert({ user_id: userId, ...patch, updated_by: staff.id, updated_at: new Date().toISOString() });
  if (error) throw new Error(`user_restrictions: ${error.message}`);
}

/** Bans (durationId) or lifts the ban (null). Also blocks sign-in in Supabase Auth. */
export async function setBan(staff: Staff, userId: string, durationId: string | null, reason: string): Promise<void> {
  await authorize(staff, userId, "ban");
  let until: string | null = null;
  if (durationId !== null) {
    until = sanctionUntil(durationId);
    if (!until) throw new AdminError("Durée inconnue.");
  }
  const banDuration = until === null
    ? "none"
    : isPermanent(until)
      ? ADMIN_CONFIG.permanentAuthBan
      : `${Math.ceil((new Date(until).getTime() - Date.now()) / 3_600_000)}h`;
  const { error } = await db().auth.admin.updateUserById(userId, { ban_duration: banDuration });
  if (error) throw new Error(`auth ban: ${error.message}`);
  await upsertRestriction(staff, userId, { banned_until: until, ban_reason: until ? cleanReason(reason) : null });
  await log(staff, userId, until ? "ban" : "unban", until ? { until, reason: cleanReason(reason) } : {});
}

/** Mutes (durationId) or unmutes (null). Applies to chat and messages when they exist. */
export async function setMute(staff: Staff, userId: string, durationId: string | null, reason: string): Promise<void> {
  await authorize(staff, userId, "mute");
  let until: string | null = null;
  if (durationId !== null) {
    until = sanctionUntil(durationId);
    if (!until) throw new AdminError("Durée inconnue.");
  }
  await upsertRestriction(staff, userId, { muted_until: until, mute_reason: until ? cleanReason(reason) : null });
  await log(staff, userId, until ? "mute" : "unmute", until ? { until, reason: cleanReason(reason) } : {});
}

/** Gives (positive) or removes (negative) QP. Returns the new balance. */
export async function adjustQp(staff: Staff, userId: string, amount: number, reason: string): Promise<number> {
  await authorize(staff, userId, "adjust_qp");
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > ADMIN_CONFIG.maxQpPerAction) {
    throw new AdminError(`Montant entre 1 et ${ADMIN_CONFIG.maxQpPerAction.toLocaleString("fr-FR")} (négatif pour retirer).`);
  }
  const why = cleanReason(reason);
  const ref = `admin:${Date.now()}:${crypto.randomUUID().slice(0, 8)}`;
  const { data, error } = await db().rpc("admin_adjust_qp", {
    p_user: userId, p_amount: amount, p_ref: ref, p_reason: why ? `Admin : ${why}` : "Admin",
  });
  if (error) throw new Error(`admin_adjust_qp: ${error.message}`);
  await log(staff, userId, "adjust_qp", { amount, reason: why, balance: Number(data) });
  return Number(data);
}

/** Sets a player's level on one theme (theme XP; the overall XP moves by the same amount). */
export async function setThemeLevel(staff: Staff, userId: string, themeId: string, level: number): Promise<void> {
  await authorize(staff, userId, "set_theme_level");
  if (!Number.isInteger(level) || level < 1 || level > ADMIN_CONFIG.maxThemeLevel) {
    throw new AdminError(`Niveau entre 1 et ${ADMIN_CONFIG.maxThemeLevel}.`);
  }
  const theme = (await listThemes()).find((t) => t.id === themeId);
  if (!theme) throw new AdminError("Thème introuvable.");
  const c = db();
  const [row, global] = await Promise.all([
    c.from("user_theme_statistics").select("xp").eq("user_id", userId).eq("theme_id", themeId).maybeSingle(),
    c.from("user_statistics").select("xp").eq("user_id", userId).maybeSingle(),
  ]);
  if (row.error ?? global.error) throw new Error(`statistics: ${(row.error ?? global.error)!.message}`);
  const before = Number(row.data?.xp ?? 0);
  const xp = totalXpForLevel(level);
  const delta = xp - before;

  const t = row.data
    ? await c.from("user_theme_statistics").update({ xp }).eq("user_id", userId).eq("theme_id", themeId)
    : await c.from("user_theme_statistics").insert({ user_id: userId, theme_id: themeId, xp });
  if (t.error) throw new Error(`user_theme_statistics: ${t.error.message}`);
  const globalXp = Math.max(0, Number(global.data?.xp ?? 0) + delta);
  const g = global.data
    ? await c.from("user_statistics").update({ xp: globalXp, updated_at: new Date().toISOString() }).eq("user_id", userId)
    : await c.from("user_statistics").insert({ user_id: userId, xp: globalXp });
  if (g.error) throw new Error(`user_statistics: ${g.error.message}`);
  await log(staff, userId, "set_theme_level", { theme: theme.name, from: levelFromXp(before).level, to: level });
}

/** Gives a mastery tier with its normal reward (QP, title, theme frame for Expert). */
export async function grantMastery(staff: Staff, userId: string, themeId: string, tierId: string): Promise<boolean> {
  await authorize(staff, userId, "grant_mastery");
  const theme = (await listThemes()).find((t) => t.id === themeId);
  const tier = MASTERY_TIERS.find((t) => t.id === tierId);
  if (!theme || !tier) throw new AdminError("Thème ou palier introuvable.");
  const cosmetics = [`title:mastery:${tier.id}:${theme.id}`];
  if (tier.givesFrame && THEME_FRAME_SLUGS.includes(theme.slug)) cosmetics.push(`frame:${themeFrameId(theme.slug)}`);
  const ok = await progressionStore.grantReward(userId, {
    ref: `m:${theme.id}:${tier.id}`, qp: tier.qp, xp: 0, cosmetics, reason: `Admin : ${tier.name} de ${theme.name}`,
  });
  if (ok) await log(staff, userId, "grant_mastery", { theme: theme.name, tier: tier.name, qp: tier.qp });
  return ok;
}

export async function grantFrame(staff: Staff, userId: string, frameId: string): Promise<void> {
  await authorize(staff, userId, "grant_frame");
  if (!frameSrc(frameId)) throw new AdminError("Cadre inconnu.");
  const { error } = await db()
    .from("user_cosmetics")
    .upsert({ user_id: userId, cosmetic_id: `frame:${frameId}`, source: `admin:${staff.id}` }, { ignoreDuplicates: true });
  if (error) throw new Error(`user_cosmetics: ${error.message}`);
  await log(staff, userId, "grant_frame", { frame: frameId });
}

export async function revokeFrame(staff: Staff, userId: string, frameId: string): Promise<void> {
  await authorize(staff, userId, "revoke_frame");
  const c = db();
  const { error } = await c.from("user_cosmetics").delete().eq("user_id", userId).eq("cosmetic_id", `frame:${frameId}`);
  if (error) throw new Error(`user_cosmetics: ${error.message}`);
  await c.from("profiles").update({ equipped_frame: null }).eq("id", userId).eq("equipped_frame", frameId);
  await log(staff, userId, "revoke_frame", { frame: frameId });
}
