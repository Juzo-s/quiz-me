"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { playerActions, useLocalPlayer } from "@/lib/player/local-store";
import { useColorScheme } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function SettingsPanel() {
  const [scheme, setScheme] = useColorScheme();
  const { history, favorites } = useLocalPlayer();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="space-y-4">
      <Row title="Apparence" text="Le mode sombre est utilisé par défaut.">
        <div className="flex rounded-md border border-border p-0.5" role="radiogroup" aria-label="Thème de couleur">
          {(["dark", "light"] as const).map((s) => (
            <button
              key={s}
              role="radio"
              aria-checked={scheme === s}
              onClick={() => setScheme(s)}
              className={cn(
                "flex h-8 cursor-pointer items-center gap-1.5 rounded px-3 text-[13px]",
                scheme === s ? "bg-surface-hover text-fg" : "text-muted hover:text-fg",
              )}
            >
              {s === "dark" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
              {s === "dark" ? "Sombre" : "Clair"}
            </button>
          ))}
        </div>
      </Row>

      <Row title="Langue" text="L'anglais arrive avec les traductions de contenu (phase 2).">
        <select
          className="h-9 rounded-md border border-border bg-surface-sunken px-2 text-sm"
          aria-label="Langue"
          value="fr"
          onChange={() => {}}
        >
          <option value="fr">Français</option>
          <option value="en" disabled>English (bientôt)</option>
        </select>
      </Row>

      <Row
        title="Progression locale"
        text={`${history.length} partie${history.length > 1 ? "s" : ""} et ${favorites.length} favori${favorites.length > 1 ? "s" : ""} enregistrés sur cet appareil.`}
      >
        {done ? (
          <span className="text-[13px] text-success" role="status">Progression effacée</span>
        ) : confirming ? (
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>Annuler</Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                playerActions.reset();
                setConfirming(false);
                setDone(true);
              }}
            >
              Confirmer l&apos;effacement
            </Button>
          </div>
        ) : (
          <Button variant="outline" size="sm" disabled={!history.length && !favorites.length} onClick={() => setConfirming(true)}>
            Effacer
          </Button>
        )}
      </Row>
    </div>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm font-medium">{title}</p>
        <p className="text-[13px] text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}
