import { isPermanent } from "./config";

const DATE = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });

export function formatDateTime(iso: string): string {
  return DATE.format(new Date(iso));
}

/** "définitivement" or "jusqu'au 6 déc. 2026, 14:00". */
export function formatSanctionEnd(until: string): string {
  return isPermanent(until) ? "définitivement" : `jusqu'au ${formatDateTime(until)}`;
}
