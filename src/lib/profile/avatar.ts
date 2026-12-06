/**
 * Profile photo helpers. Pure and client-safe.
 *
 * Photos live in the public Supabase Storage bucket `avatars`, at
 * `<user id>/<random>.webp`. The database keeps only that path
 * (`profiles.avatar_path`); the URL is derived here.
 */

export const AVATAR_BUCKET = "avatars";

const PATH_RE = /^[0-9a-f-]{36}\/[A-Za-z0-9_-]{8,64}\.webp$/;

export function isAvatarPath(v: unknown): v is string {
  return typeof v === "string" && PATH_RE.test(v);
}

/** Public URL of a stored photo, or null when there is none (or the path is not ours). */
export function avatarUrl(supabaseUrl: string | null | undefined, path: string | null | undefined): string | null {
  if (!supabaseUrl || !isAvatarPath(path)) return null;
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${AVATAR_BUCKET}/${path}`;
}

/** New object path for a user. `token` must be random (a fresh name defeats stale caches). */
export function newAvatarPath(userId: string, token: string): string {
  return `${userId}/${token}.webp`;
}

/**
 * Hosts we accept a provider photo from. `user_metadata` can be edited by its
 * owner, so the server only ever fetches from these (no request to arbitrary URLs).
 */
const PROVIDER_HOSTS = ["cdn.discordapp.com", "lh3.googleusercontent.com", "pbs.twimg.com"];

/** Photo URL that Discord, Google or X gave at sign-in, if any. */
export function providerAvatarUrl(meta: unknown): string | null {
  if (!meta || typeof meta !== "object") return null;
  const m = meta as Record<string, unknown>;
  for (const c of [m.avatar_url, m.picture]) {
    if (typeof c !== "string") continue;
    let u: URL;
    try {
      u = new URL(c);
    } catch {
      continue;
    }
    if (u.protocol !== "https:" || u.port || u.username || u.password || !PROVIDER_HOSTS.includes(u.hostname)) continue;
    // Ask for a larger picture where the provider supports it.
    if (u.hostname === "cdn.discordapp.com") u.searchParams.set("size", "512");
    if (u.hostname === "pbs.twimg.com") u.pathname = u.pathname.replace(/_normal(\.\w+)$/, "_400x400$1");
    return u.toString();
  }
  return null;
}

/** Name of the service a provider photo comes from, for the button label. */
export function providerAvatarLabel(url: string): string {
  const host = new URL(url).hostname;
  if (host === "cdn.discordapp.com") return "Discord";
  if (host === "lh3.googleusercontent.com") return "Google";
  return "X";
}
