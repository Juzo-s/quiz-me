/**
 * Supabase settings, read from the environment.
 *
 * The app has two modes:
 *  - **demo** (nothing configured): content comes from `src/data/demo`, games
 *    live in server memory, accounts are unavailable.
 *  - **database**: URL + public key + secret key are all set. Content, games and
 *    accounts use Supabase.
 * A half-configured setup stays in demo mode so the app never breaks.
 */

export interface PublicSupabaseEnv {
  url: string;
  publicKey: string;
}

export function getPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && publicKey ? { url, publicKey } : null;
}

/** Server only: the secret key bypasses Row Level Security. */
export function getSecretSupabaseKey(): string | null {
  return process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}

export function isDatabaseEnabled(): boolean {
  return getPublicSupabaseEnv() !== null && getSecretSupabaseKey() !== null;
}
