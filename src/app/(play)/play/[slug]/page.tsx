import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SoloGame } from "@/components/game/solo-game";
import { Skeleton } from "@/components/ui/skeleton";
import { getThemeBySlug, listThemes } from "@/lib/data";
import { GAME_CONFIG } from "@/lib/game/config";

export async function generateStaticParams() {
  return (await listThemes()).map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
  return { title: theme ? `Solo — ${theme.name}` : "Partie" };
}

export default function PlayPage({ params }: PageProps<"/play/[slug]">) {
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
      <PlayContent params={params} />
    </Suspense>
  );
}

async function PlayContent({ params }: { params: PageProps<"/play/[slug]">["params"] }) {
  const { slug } = await params;
  const theme = await getThemeBySlug(slug);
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
