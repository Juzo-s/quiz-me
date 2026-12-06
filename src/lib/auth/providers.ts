import { PROFILE_CONFIG } from "@/lib/progression/config";
import { validateUsername } from "./validation";

/**
 * Social sign-in (OAuth through Supabase Auth). Pure helpers, shared by the
 * login pages, the server action and the onboarding step.
 *
 * A provider only shows up once it is listed in `AUTH_PROVIDERS` (server env),
 * which is set after its OAuth app has been created and entered in Supabase.
 * Until then no button is shown, so nothing looks available that isn't.
 */

export const OAUTH_PROVIDERS = [
  { id: "google", label: "Google" },
  { id: "discord", label: "Discord" },
  // Supabase's "X / Twitter (OAuth 2.0)" provider. The old OAuth 1.0a one is "twitter".
  { id: "x", label: "X (Twitter)" },
] as const;

export type OAuthProviderId = (typeof OAUTH_PROVIDERS)[number]["id"];
export interface OAuthProviderInfo {
  id: OAuthProviderId;
  label: string;
}

export function isOAuthProvider(v: unknown): v is OAuthProviderId {
  return typeof v === "string" && OAUTH_PROVIDERS.some((p) => p.id === v);
}

/** Parses `AUTH_PROVIDERS` ("google,discord,x"). Unknown names are ignored; order follows `OAUTH_PROVIDERS`. */
export function parseEnabledProviders(raw: string | undefined | null): OAuthProviderInfo[] {
  const wanted = new Set(
    (raw ?? "").split(",").map((s) => s.trim().toLowerCase()).map((s) => (s === "twitter" ? "x" : s)),
  );
  return OAUTH_PROVIDERS.filter((p) => wanted.has(p.id)).map((p) => ({ id: p.id, label: p.label }));
}

/** OAuth error codes sent back to `/auth/callback`, mapped to the login page's `?error=` values. */
export function oauthErrorKind(code: string | null): "cancelled" | "oauth" {
  return code === "access_denied" ? "cancelled" : "oauth";
}

/**
 * Turns the name a provider gave us (`user_metadata`) into a pseudo the
 * onboarding form can pre-fill. Only a suggestion: the player still confirms
 * it, and uniqueness is checked on insert. Returns null when nothing usable.
 */
export function suggestUsername(meta: unknown): string | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  const custom = m.custom_claims && typeof m.custom_claims === "object" ? (m.custom_claims as Record<string, unknown>) : {};
  const candidates = [m.user_name, m.preferred_username, custom.global_name, m.name, m.full_name];
  const { max } = PROFILE_CONFIG.username;
  for (const c of candidates) {
    if (typeof c !== "string") continue;
    const cleaned = c
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/#\d+$/, "") // legacy Discord discriminator
      .replace(/[^A-Za-z0-9_]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, max)
      .replace(/_$/, "");
    if (!validateUsername(cleaned)) return cleaned;
  }
  return null;
}
