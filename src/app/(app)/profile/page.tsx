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
    const overview = await getPlayerOverview(account.userId);
    return <AccountProfile profile={account.profile} roles={account.roles} overview={overview} themes={themes} />;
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
