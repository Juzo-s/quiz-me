import type { Metadata } from "next";
import { ShoppingBag } from "lucide-react";
import { ComingSoon } from "@/components/layout/coming-soon";

export const metadata: Metadata = { title: "Boutique" };

export default function Page() {
  return (
    <ComingSoon
      icon={ShoppingBag}
      title="Boutique"
      phase={6}
      summary="Des cosmétiques achetables en Quiz Points. Aucun avantage en jeu, aucun paiement réel."
      features={[
        "Cadres d'avatar, bannières, avatars et titres cosmétiques",
        "Raretés, prévisualisation et inventaire",
        "Registre de transactions atomique et idempotent",
      ]}
    />
  );
}
