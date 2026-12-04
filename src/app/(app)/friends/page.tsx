import type { Metadata } from "next";
import { Users } from "lucide-react";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Amis" };

export default function Page() {
  return (
    <ComingSoon
      icon={Users}
      title="Amis"
      phase={7}
      summary="Ajoute tes amis, vois qui est en ligne et défie-les en duel."
      features={[
        "Recherche par pseudo, demandes d'ami, blocage",
        "Statut en ligne et en partie",
        "Invitations en duel et chat global",
      ]}
    />
  );
}
