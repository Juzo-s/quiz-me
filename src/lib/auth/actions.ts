"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSessionClient, getAdminClient } from "@/lib/supabase/server";
import { isOAuthProvider } from "./providers";
import { enabledOAuthProviders, getAccount } from "./session";
import {
  safeNextPath,
  validateCountry,
  validateEmail,
  validatePassword,
  validateUsername,
  type FieldErrors,
} from "./validation";

/**
 * Account Server Actions. Each one re-reads the session itself and validates
 * every field again: the browser's checks are only a convenience.
 */

export interface FormState<K extends string = string> {
  error?: string;
  fieldErrors?: FieldErrors<K>;
  message?: string;
  values?: Partial<Record<K, string>>;
}

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

async function siteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function authMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "E-mail ou mot de passe incorrect.";
  if (m.includes("email not confirmed")) return "Confirme d'abord ton adresse e-mail (lien reçu par e-mail).";
  if (m.includes("rate limit") || m.includes("too many")) return "Trop de tentatives. Réessaie dans quelques minutes.";
  if (m.includes("already registered")) return "Un compte existe déjà avec cette adresse.";
  if (m.includes("weak") || m.includes("pwned")) return "Mot de passe trop faible ou déjà exposé dans une fuite. Choisis-en un autre.";
  if (m.includes("same") && m.includes("password")) return "Le nouveau mot de passe doit être différent de l'ancien.";
  return "Une erreur est survenue. Réessaie.";
}

export async function signIn(_prev: FormState<"email" | "password">, fd: FormData): Promise<FormState<"email" | "password">> {
  const email = str(fd, "email").trim();
  const password = str(fd, "password");
  const next = safeNextPath(str(fd, "next"), "/");
  if (validateEmail(email) || !password) {
    return { error: "E-mail ou mot de passe incorrect.", values: { email } };
  }
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authMessage(error.message), values: { email } };

  const account = await getAccount();
  revalidatePath("/", "layout");
  redirect(account.status === "needs_profile" ? `/onboarding?next=${encodeURIComponent(next)}` : next);
}

export async function signUp(_prev: FormState<"email" | "password">, fd: FormData): Promise<FormState<"email" | "password">> {
  const email = str(fd, "email").trim();
  const password = str(fd, "password");
  const fieldErrors: FieldErrors<"email" | "password"> = {};
  const e1 = validateEmail(email);
  const e2 = validatePassword(password);
  if (e1) fieldErrors.email = e1;
  if (e2) fieldErrors.password = e2;
  if (e1 || e2) return { fieldErrors, values: { email } };

  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/onboarding` },
  });
  if (error) return { error: authMessage(error.message), values: { email } };

  if (data.session) {
    // E-mail confirmation is disabled on the project: the account is ready.
    revalidatePath("/", "layout");
    redirect("/onboarding");
  }
  return { message: `Un lien de confirmation a été envoyé à ${email}. Ouvre-le pour activer ton compte.`, values: { email } };
}

/**
 * Starts a social sign-in. Supabase returns the provider's consent URL (PKCE:
 * the code verifier is stored in a cookie), the provider sends the player back
 * to Supabase, then to `/auth/callback`, which opens the session.
 * Same e-mail as an existing account: Supabase links both to one user.
 */
export async function signInWithProvider(fd: FormData): Promise<void> {
  const provider = str(fd, "provider");
  const next = safeNextPath(str(fd, "next"), "/");
  if (!isOAuthProvider(provider) || !enabledOAuthProviders().some((p) => p.id === provider)) {
    redirect("/login?error=oauth");
  }
  const supabase = await createSessionClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) {
    console.error("signInWithProvider", provider, error?.message);
    redirect("/login?error=oauth");
  }
  redirect(data.url);
}

export async function signOut(): Promise<void> {
  const supabase = await createSessionClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestPasswordReset(_prev: FormState<"email">, fd: FormData): Promise<FormState<"email">> {
  const email = str(fd, "email").trim();
  const err = validateEmail(email);
  if (err) return { fieldErrors: { email: err }, values: { email } };
  const supabase = await createSessionClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit|too many/i.test(error.message)) return { error: authMessage(error.message), values: { email } };
  // Same answer whether or not the address has an account.
  return { message: "Si un compte existe pour cette adresse, un lien de réinitialisation vient d'être envoyé.", values: { email } };
}

export async function updatePassword(_prev: FormState<"password">, fd: FormData): Promise<FormState<"password">> {
  const password = str(fd, "password");
  const err = validatePassword(password);
  if (err) return { fieldErrors: { password: err } };
  const supabase = await createSessionClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { error: "Lien expiré. Demande un nouveau lien de réinitialisation." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authMessage(error.message) };
  revalidatePath("/", "layout");
  redirect("/profile");
}

/** Deterministic avatar colour so a new profile looks distinct without any upload. */
const hueFor = (id: string) => {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
};

export async function createProfile(
  _prev: FormState<"username" | "country">,
  fd: FormData,
): Promise<FormState<"username" | "country">> {
  const username = str(fd, "username").trim();
  const country = str(fd, "country");
  const next = safeNextPath(str(fd, "next"), "/profile");
  const values = { username, country };

  const account = await getAccount();
  if (account.status === "signed_in") redirect(next);
  if (account.status !== "needs_profile") redirect("/login");

  const fieldErrors: FieldErrors<"username" | "country"> = {};
  const e1 = validateUsername(username);
  const e2 = validateCountry(country);
  if (e1) fieldErrors.username = e1;
  if (e2) fieldErrors.country = e2;
  if (e1 || e2) return { fieldErrors, values };

  const { error } = await getAdminClient().from("profiles").insert({
    id: account.userId,
    username,
    country_code: country,
    avatar_hue: hueFor(account.userId),
  });
  if (error) {
    if (error.code === "23505") {
      return error.message.includes("username")
        ? { fieldErrors: { username: "Ce pseudo est déjà pris." }, values }
        : { error: "Ton profil existe déjà.", values };
    }
    console.error("createProfile", error);
    return { error: "Impossible de créer le profil. Réessaie.", values };
  }
  revalidatePath("/", "layout");
  redirect(next);
}
