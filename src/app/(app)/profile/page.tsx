import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { UserPlus } from "lucide-react";
import { AccountProfile } from "@/components/profile/account-profile";
import { GuestProfile } from "@/components/profile/guest-profile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccount } from "@/lib/auth/session";
import { listThemes } from "@/lib/data";
import { getPlayerOverview } from "@/lib/player/overview.server";
import { frameSrc, THEME_FRAME_SLUGS, themeFrameId } from "@/lib/progression/cosmetics";
import { ACHIEVEMENTS } from "@/lib/progression/missions-config";
import type { ProfileCosmetics } from "@/components/profile/account-profile";

export const metadata: Metadata = { title: "Mon profil" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px]" />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const [account, allThemes] = await Promise.all([getAccount(), listThemes()]);
  const themes = allThemes.map((t) => ({ id: t.id, slug: t.slug, name: t.name, visual: t.visual }));

  if (account.status === "signed_in") {
    const [overview, cosmetics] = await Promise.all([getPlayerOverview(account.userId), loadCosmetics(account.userId, allThemes)]);
    return (
      <AccountProfile
        profile={account.profile} roles={account.roles} overview={overview} themes={themes} cosmetics={cosmetics}
        providerAvatarUrl={account.providerAvatarUrl}
        photosEnabled={account.avatarsEnabled}
      />
    );
  }
  if (account.status === "needs_profile") {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-border bg-surface p-6 text-center">
        <p className="font-semibold">Ton compte est créé</p>
        <p className="text-[13px] text-muted">Choisis ton pseudo et ton pays pour activer ton profil.</p>
        <Button asChild><Link href="/onboarding"><UserPlus /> Créer mon profil</Link></Button>
      </div>
    );
  }
  return <GuestProfile themes={themes} accountsEnabled={account.status === "guest"} />;
}

const prettySlug = (slug: string) => slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");

/** Every frame, owned or not, for the showcase. Null if the missions tables are not there yet. */
async function loadCosmetics(userId: string, themes: Array<{ slug: string; name: string }>): Promise<ProfileCosmetics | null> {
  try {
    const { getCosmetics } = await import("@/lib/progression/service");
    const c = await getCosmetics(userId);
    const owned = new Set(c.frames.map((f) => f.id));
    const achievementFrames = ACHIEVEMENTS.filter((a) => a.id !== "esprit-equipe").map((a) => ({
      id: a.frame, label: a.name, condition: a.unavailable ? `${a.description} (${a.unavailable.toLowerCase()})` : a.description,
    }));
    const themeFrames = THEME_FRAME_SLUGS.map((slug) => ({
      id: themeFrameId(slug),
      label: themes.find((t) => t.slug === slug)?.name ?? prettySlug(slug),
      condition: themes.some((t) => t.slug === slug) ? "Palier Expert du thème" : "Thème à venir",
    }));
    const frames = [...achievementFrames, ...themeFrames]
      .map((f) => ({ ...f, src: frameSrc(f.id)!, owned: owned.has(f.id) }))
      .filter((f) => f.src)
      .sort((a, b) => Number(b.owned) - Number(a.owned));
    return { frames, titles: c.titles, equippedFrame: c.equippedFrame, equippedTitle: c.equippedTitle };
  } catch (err) {
    console.error("profile cosmetics", err);
    return null;
  }
}
