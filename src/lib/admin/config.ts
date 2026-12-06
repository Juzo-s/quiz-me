/**
 * Admin panel limits and choices. Client-safe.
 */

export interface DurationOption {
  id: string;
  label: string;
  /** null = permanent. */
  hours: number | null;
}

export const SANCTION_DURATIONS: readonly DurationOption[] = [
  { id: "1h", label: "1 heure", hours: 1 },
  { id: "24h", label: "24 heures", hours: 24 },
  { id: "7d", label: "7 jours", hours: 24 * 7 },
  { id: "30d", label: "30 jours", hours: 24 * 30 },
  { id: "perm", label: "Définitif", hours: null },
];

export const ADMIN_CONFIG = {
  /** Largest QP amount given or removed in one action. */
  maxQpPerAction: 100_000,
  /** Highest theme level an admin can set. */
  maxThemeLevel: 100,
  reasonMax: 300,
  searchLimit: 25,
  logPageSize: 30,
  /** Stored as the end date of a permanent sanction. */
  permanentUntil: "9999-12-31T00:00:00Z",
  /** Supabase Auth ban length used for a permanent ban (about 100 years). */
  permanentAuthBan: "876000h",
} as const;

export function sanctionUntil(durationId: string, now = Date.now()): string | null {
  const d = SANCTION_DURATIONS.find((x) => x.id === durationId);
  if (!d) return null;
  return d.hours === null ? ADMIN_CONFIG.permanentUntil : new Date(now + d.hours * 3_600_000).toISOString();
}

export function isPermanent(until: string): boolean {
  return new Date(until).getUTCFullYear() >= 9999;
}
