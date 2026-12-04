"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
      <TriangleAlert className="size-6 text-error" />
      <p className="text-sm font-medium">Quelque chose s&apos;est mal passé.</p>
      <Button variant="secondary" onClick={reset}><RotateCcw /> Réessayer</Button>
    </div>
  );
}
