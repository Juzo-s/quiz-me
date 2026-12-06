import { can, ROLES, topRole, type Role } from "@/lib/auth/roles";

/**
 * Who may do what in the admin panel. Pure and client-safe; the server
 * re-checks every action with these rules.
 */

export type AdminAction =
  | "view_stats"
  | "rename"
  | "ban"
  | "mute"
  | "adjust_qp"
  | "set_theme_level"
  | "grant_mastery"
  | "grant_frame"
  | "revoke_frame";

const NEEDS: Record<AdminAction, "moderate" | "manage_players" | "staff"> = {
  view_stats: "staff",
  rename: "moderate",
  ban: "moderate",
  mute: "moderate",
  adjust_qp: "manage_players",
  set_theme_level: "manage_players",
  grant_mastery: "manage_players",
  grant_frame: "manage_players",
  revoke_frame: "manage_players",
};

/** Can open /admin at all. */
export function isStaff(roles: readonly Role[]): boolean {
  return can(roles, "moderate") || can(roles, "manage_players");
}

export function mayDo(roles: readonly Role[], action: AdminAction): boolean {
  const need = NEEDS[action];
  return need === "staff" ? isStaff(roles) : can(roles, need);
}

const SANCTIONS: readonly AdminAction[] = ["ban", "mute", "rename"];

/**
 * Whether `actor` may apply `action` to `target`.
 *  - Nobody bans, mutes or renames themself.
 *  - A staff member can only be acted on by someone of a strictly higher role
 *    (a super admin can act on anyone but themself for sanctions).
 */
export function mayActOn(
  actor: { id: string; roles: readonly Role[] },
  target: { id: string; roles: readonly Role[] },
  action: AdminAction,
): boolean {
  if (!mayDo(actor.roles, action)) return false;
  const self = actor.id === target.id;
  if (self) return !SANCTIONS.includes(action);
  const targetTop = topRole(target.roles);
  if (targetTop === "player") return true;
  const actorTop = topRole(actor.roles);
  return actorTop === "super_admin" || ROLES.indexOf(actorTop) > ROLES.indexOf(targetTop);
}
