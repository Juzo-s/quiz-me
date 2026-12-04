import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Classements" };

export default function Page() {
  return (
    <ComingSoon
      icon={Trophy}
      title="Classements"
      phase={5}
      summary="Les classements ont besoin de comptes et de scores enregistrés côté serveur pour être fiables."
      features={[
        "XP globale, XP thématique, MMR, victoires, meilleur score solo et record survie",
        "Périodes hebdomadaire, mensuelle, saisonnière et historique",
        "Filtres monde, continent et pays",
        "Podium, position personnelle et archives des champions",
      ]}
    />
  );
}
