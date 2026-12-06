import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { ProfileForm } from "@/components/auth/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccount } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/validation";
import { countryOptions } from "@/lib/countries";

export const metadata: Metadata = { title: "Créer mon profil" };

export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <AuthCard title="Crée ton profil" description="Ton pseudo est unique et visible dans les classements.">
      <Suspense fallback={<Skeleton className="h-56" />}>
        <Onboarding searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Onboarding({ searchParams }: { searchParams: PageProps<"/onboarding">["searchParams"] }) {
  const raw = (await searchParams).next;
  const next = safeNextPath(typeof raw === "string" ? raw : null, "/profile");
  const account = await getAccount();
  if (account.status === "guest") redirect("/login?next=/onboarding");
  if (account.status === "signed_in") redirect(next);
  if (account.status !== "needs_profile") redirect("/");
  return <ProfileForm countries={countryOptions("fr")} next={next} suggestedUsername={account.suggestedUsername} />;
}
