import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Target, UserPlus } from "lucide-react";
import { MissionsBoard } from "@/components/missions/missions-board";
import { ComingSoon } from "@/components/layout/coming-soon";
import { FrameImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getAccount } from "@/lib/auth/session";
import { frameSrc } from "@/lib/progression/cosmetics";
import { ACHIEVEMENTS, DAILY_MISSIONS } from "@/lib/progression/missions-config";

export const metadata: Metadata = { title: "Missions" };

export default function Page() {
  return (
    <Suspense fallback={<Skeleton className="h-[640px]" />}>
      <MissionsContent />
    </Suspense>
  );
}

async function MissionsContent() {
  const account = await getAccount();
  if (account.status === "unavailable") {
    return (
      <ComingSoon
        icon={Target}
        title="Missions"
        phase={6}
        summary="Les missions demandent les comptes joueurs, qui ne sont pas configurés sur cette installation."
        features={["Missions quotidiennes et hebdomadaires", "Maîtrise de thème et cadres de profil", "Récompenses en Quiz Points"]}
      />
    );
  }
  if (account.status !== "signed_in") return <GuestMissions needsProfile={account.status === "needs_profile"} />;

  const { getProgressPage } = await import("@/lib/progression/service");
  let page;
  try {
    page = await getProgressPage(account.userId);
  } catch (err) {
    console.error("missions page", err);
    return (
      <div className="mx-auto max-w-md space-y-2 rounded-xl border border-border bg-surface p-6 text-center">
        <p className="font-semibold">Missions indisponibles pour le moment</p>
        <p className="text-[13px] text-muted">La base de données n&apos;est pas encore prête pour les missions. Réessaie plus tard.</p>
      </div>
    );
  }
  return <MissionsBoard view={page.view} balance={page.balance} />;
}

function GuestMissions({ needsProfile }: { needsProfile: boolean }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-surface p-6 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Missions</h1>
          <p className="mt-1 text-sm text-muted">
            3 missions par jour, 5 par semaine, des paliers de maîtrise par thème et 16 cadres de profil à débloquer.
            {needsProfile ? " Termine ton profil pour commencer." : " Crée un compte pour que tes parties comptent."}
          </p>
        </div>
        <Button asChild>
          <Link href={needsProfile ? "/onboarding" : "/signup"}><UserPlus /> {needsProfile ? "Créer mon profil" : "Créer un compte"}</Link>
        </Button>
      </div>

      <section aria-labelledby="examples" className="space-y-3">
        <h2 id="examples" className="text-base font-semibold">Exemples de missions du jour</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DAILY_MISSIONS.filter((m) => !m.title.includes("{")).slice(0, 6).map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
              {m.title}
              <span className="shrink-0 text-[13px] font-medium text-legendary">+{m.qp} QP</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="frames" className="space-y-3">
        <h2 id="frames" className="text-base font-semibold">Cadres à débloquer</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {ACHIEVEMENTS.map((a) => {
            const src = frameSrc(a.frame);
            return (
              <li key={a.id} className="flex flex-col items-center text-center">
                {src && <FrameImage src={src} className="size-16" />}
                <span className="mt-1 text-[11px] text-muted">{a.name}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
