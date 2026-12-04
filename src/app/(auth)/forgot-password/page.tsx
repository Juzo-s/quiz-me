import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/auth-card";
import { ForgotPasswordForm } from "@/components/auth/auth-forms";

export const metadata: Metadata = { title: "Mot de passe oublié" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Mot de passe oublié" description="Indique ton e-mail : tu recevras un lien pour en choisir un nouveau.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
