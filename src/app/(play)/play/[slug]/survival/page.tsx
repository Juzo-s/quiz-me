import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SoloGame } from "@/components/game/solo-game";
import { Skeleton } from "@/components/ui/skeleton";
import { getThemeBySlug, listThemes } from "@/lib/data";
import { GAME_CONFIG } from "@/lib/game/config";

export async function generateStaticParams() {
  return (await listThemes()).filter((t) => t.modes.survival).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[slug]/survival">): Promise<Metadata> {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  return { title: theme ? `Survie — ${theme.name}` : "Survie" };
}

export default function SurvivalPage({ params }: PageProps<"/play/[slug]/survival">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-4" aria-busy="true">
          <Skeleton className="aspect-[16/9] w-full rounded-xl" />
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-24" />
          <Skeleton className="h-11" />
        </div>
      }
    >
      <SurvivalContent params={params} />
    </Suspense>
  );
}

async function SurvivalContent({ params }: { params: PageProps<"/play/[slug]/survival">["params"] }) {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  if (!theme || !theme.modes.survival) notFound();
  const cfg = GAME_CONFIG.survival;

  return (
    <SoloGame
      mode="survival"
      theme={{ id: theme.id, slug: theme.slug, name: theme.name, visual: theme.visual, questionCount: theme.questionCount }}
      config={{
        questionCount: theme.questionCount,
        timeLimitSeconds: cfg.timeLimitSeconds,
        readingDelayMs: cfg.readingDelayMs,
        lives: cfg.lives,
      }}
    />
  );
}
