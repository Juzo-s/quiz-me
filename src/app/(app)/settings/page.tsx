import type { Metadata } from "next";
import { SettingsPanel } from "@/components/profile/settings-panel";

export const metadata: Metadata = { title: "Paramètres" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Paramètres</h1>
        <p className="mt-1 text-sm text-muted">Compte, confidentialité et notifications arriveront avec les comptes (phase 2).</p>
      </div>
      <SettingsPanel />
    </div>
  );
}
