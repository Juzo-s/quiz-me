import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { SignupForm } from "@/components/auth/auth-forms";
import { enabledOAuthProviders } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Créer un compte" };

export default function SignupPage() {
  return (
    <AuthCard title="Créer un compte" description="Gratuit. Tu choisiras ton pseudo juste après.">
      <SignupForm providers={enabledOAuthProviders()} />
    </AuthCard>
  );
}
