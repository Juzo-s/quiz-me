import type { DemoPlayer } from "@/lib/types";

/**
 * FICTIONAL PLAYERS — used only to preview leaderboard layouts.
 * They are never presented as real or online players (`isFictional: true`).
 */
export const DEMO_PLAYERS: DemoPlayer[] = [
  { id: "demo-1", username: "Orbite", countryCode: "MA", title: "Encyclopédie vivante", level: 42, isFictional: true },
  { id: "demo-2", username: "Kestrel", countryCode: "FR", title: "Éclair", level: 39, isFictional: true },
  { id: "demo-3", username: "Nova_7", countryCode: "BE", title: "Le Connaisseur", level: 35, isFictional: true },
  { id: "demo-4", username: "Lune", countryCode: "CA", title: "Explorateur", level: 31, isFictional: true },
  { id: "demo-5", username: "Taro", countryCode: "JP", title: "Sans faute", level: 28, isFictional: true },
  { id: "demo-6", username: "Mira", countryCode: "AE", title: "Le Connaisseur", level: 24, isFictional: true },
];
