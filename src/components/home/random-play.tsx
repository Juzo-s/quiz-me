"use client";

import { useRouter } from "next/navigation";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RandomPlayButton({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      onClick={() => router.push(`/play/${slugs[Math.floor(Math.random() * slugs.length)]}`)}
    >
      <Shuffle /> Thème au hasard
    </Button>
  );
}
