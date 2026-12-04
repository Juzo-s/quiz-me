import type { Metadata } from "next";
import { Target } from "lucide-react";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Missions" };

export default function Page() {
  return (
    <ComingSoon
      icon={Target}
      title="Missions"
      phase={6}
      summary="Des objectifs quotidiens, hebdomadaires et événementiels récompensés en Quiz Points."
      features={[
        "Missions quotidiennes : jouer 5 parties, donner 30 bonnes réponses…",
        "Missions hebdomadaires et permanentes liées aux titres",
        "Récompenses distribuées côté serveur, réclamables une seule fois",
      ]}
    />
  );
}
