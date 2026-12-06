import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/auth-forms";
import { enabledOAuthProviders } from "@/lib/auth/session";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage() {
  return (
    <AuthCard title="Connexion" description="Retrouve ta progression, ton historique et tes classements.">
      <Suspense fallback={<Skeleton className="h-64" />}>
        <LoginForm providers={enabledOAuthProviders()} />
      </Suspense>
    </AuthCard>
  );
}
