import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicSupabaseEnv, getSecretSupabaseKey, isDatabaseEnabled } from "./config";

/**
 * Supabase clients for server code.
 *
 *  - `createSessionClient`: acts as the signed-in user (cookies). Auth calls only.
 *  - `getPublicClient`: anonymous, cookie-free. Safe inside `"use cache"`.
 *  - `getAdminClient`: secret key, bypasses RLS. Every write goes through it,
 *    always after the caller has been authorised by our own code.
 */

const noPersist = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

export async function createSessionClient(): Promise<SupabaseClient> {
  const env = getPublicSupabaseEnv();
  if (!env) throw new Error("Supabase is not configured");
  const store = await cookies();
  return createServerClient(env.url, env.publicKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(toSet) {
        try {
          for (const { name, value, options } of toSet) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the cookies instead.
        }
      },
    },
  });
}

let publicClient: SupabaseClient | undefined;
export function getPublicClient(): SupabaseClient {
  const env = getPublicSupabaseEnv();
  if (!env) throw new Error("Supabase is not configured");
  return (publicClient ??= createClient(env.url, env.publicKey, noPersist));
}

let adminClient: SupabaseClient | undefined;
export function getAdminClient(): SupabaseClient {
  const env = getPublicSupabaseEnv();
  const secret = getSecretSupabaseKey();
  if (!env || !secret || !isDatabaseEnabled()) throw new Error("Supabase is not configured");
  return (adminClient ??= createClient(env.url, secret, noPersist));
}
