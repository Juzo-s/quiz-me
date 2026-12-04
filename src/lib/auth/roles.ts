/** Roles, from least to most privileged. Checked on the server; RLS mirrors them. */
export const ROLES = ["player", "moderator", "content_manager", "admin", "super_admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  player: "Joueur",
  moderator: "Modérateur",
  content_manager: "Gestionnaire de contenu",
  admin: "Administrateur",
  super_admin: "Super administrateur",
};

/** What each role may do. Admins inherit everything below them except moderation-specific grants they already include. */
export type Permission = "play" | "moderate" | "manage_content" | "manage_players" | "manage_roles";

const GRANTS: Record<Role, Permission[]> = {
  player: ["play"],
  moderator: ["play", "moderate"],
  content_manager: ["play", "manage_content"],
  admin: ["play", "moderate", "manage_content", "manage_players"],
  super_admin: ["play", "moderate", "manage_content", "manage_players", "manage_roles"],
};

export function can(roles: readonly Role[], permission: Permission): boolean {
  return roles.some((r) => GRANTS[r]?.includes(permission));
}

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

/** The highest role, for display. */
export function topRole(roles: readonly Role[]): Role {
  return [...roles].sort((a, b) => ROLES.indexOf(b) - ROLES.indexOf(a))[0] ?? "player";
}
