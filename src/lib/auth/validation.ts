import { PROFILE_CONFIG } from "@/lib/progression/config";
import { isCountryCode } from "@/lib/countries";

/** Input rules for accounts and profiles. Shared by forms and server actions; the server re-checks. */

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

const RESERVED = new Set([
  "admin", "administrateur", "moderateur", "moderator", "quizme", "quiz_me", "support", "staff",
  "system", "systeme", "root", "null", "undefined", "invite", "guest", "bot",
]);

export function validateUsername(raw: string): string | null {
  const u = raw.trim();
  const { min, max } = PROFILE_CONFIG.username;
  if (u.length < min || u.length > max) return `Entre ${min} et ${max} caractères.`;
  if (!/^[A-Za-z0-9_]+$/.test(u)) return "Lettres sans accent, chiffres et _ uniquement.";
  if (RESERVED.has(u.toLowerCase())) return "Ce pseudo est réservé.";
  return null;
}

export function validateEmail(raw: string): string | null {
  const e = raw.trim();
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "Adresse e-mail invalide.";
  return null;
}

export function validatePassword(raw: string): string | null {
  const { min, max } = PROFILE_CONFIG.password;
  if (raw.length < min) return `Au moins ${min} caractères.`;
  if (raw.length > max) return `${max} caractères maximum.`;
  if (!/[A-Za-z]/.test(raw) || !/[0-9]/.test(raw)) return "Mélange lettres et chiffres.";
  return null;
}

export function validateCountry(raw: string): string | null {
  return isCountryCode(raw) ? null : "Choisis un pays dans la liste.";
}

/** Only same-site relative paths are allowed as post-login destinations. */
export function safeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}
