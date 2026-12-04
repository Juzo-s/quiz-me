import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SoloGame } from "@/components/game/solo-game";
import { getThemeBySlug, listThemes } from "@/lib/data";
import { GAME_CONFIG } from "@/lib/game/config";

export function generateStaticParams() {
  return listThemes().map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  return { title: theme ? `Solo — ${theme.name}` : "Partie" };
}

export default async function PlayPage({ params }: PageProps<"/play/[slug]">) {
  const { slug } = await params;
  const theme = getThemeBySlug(slug);
  if (!theme) notFound();

  return (
    <SoloGame
      theme={{ id: theme.id, slug: theme.slug, name: theme.name, visual: theme.visual, questionCount: theme.questionCount }}
      config={{
        questionCount: GAME_CONFIG.solo.questionCount,
        timeLimitSeconds: GAME_CONFIG.solo.timeLimitSeconds,
        readingDelayMs: GAME_CONFIG.solo.readingDelayMs,
      }}
    />
  );
}
