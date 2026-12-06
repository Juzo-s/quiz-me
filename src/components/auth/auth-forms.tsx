"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { LogIn, UserPlus } from "lucide-react";
import {
  createProfile, requestPasswordReset, signIn, signUp, updatePassword, type FormState,
} from "@/lib/auth/actions";
import type { OAuthProviderInfo } from "@/lib/auth/providers";
import { PROFILE_CONFIG } from "@/lib/progression/config";
import { Field, FormAlert, SubmitButton } from "./form-parts";
import { SocialSignIn } from "./social-sign-in";

const URL_ERRORS: Record<string, string> = {
  link: "Ce lien n'est plus valide. Demande-en un nouveau.",
  oauth: "La connexion avec ce service a échoué. Réessaie ou utilise ton e-mail.",
  cancelled: "Connexion annulée.",
};

export function LoginForm({ providers = [] }: { providers?: OAuthProviderInfo[] }) {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const urlError = URL_ERRORS[params.get("error") ?? ""];
  const [state, action] = useActionState<FormState<"email" | "password">, FormData>(signIn, {});
  return (
    <div className="space-y-4">
      {urlError && !state.error ? <FormAlert kind="error">{urlError}</FormAlert> : null}
      <SocialSignIn providers={providers} next={next} />
      <form action={action} className="space-y-4" noValidate>
        {state.error ? <FormAlert kind="error">{state.error}</FormAlert> : null}
        <input type="hidden" name="next" value={next} />
        <Field label="E-mail" name="email" type="email" autoComplete="email" required defaultValue={state.values?.email} />
        <div className="space-y-1.5">
          <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
          <Link href="/forgot-password" className="inline-block text-xs text-muted hover:text-fg">Mot de passe oublié ?</Link>
        </div>
        <SubmitButton pendingLabel="Connexion…"><LogIn /> Se connecter</SubmitButton>
        <p className="text-center text-[13px] text-muted">
          Pas encore de compte ?{" "}
          <Link href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-primary hover:underline">
            Créer un compte
          </Link>
        </p>
      </form>
    </div>
  );
}

export function SignupForm({ providers = [] }: { providers?: OAuthProviderInfo[] }) {
  const [state, action] = useActionState<FormState<"email" | "password">, FormData>(signUp, {});
  if (state.message) return <FormAlert kind="success">{state.message}</FormAlert>;
  return (
    <div className="space-y-4">
      <SocialSignIn providers={providers} />
      <form action={action} className="space-y-4" noValidate>
        {state.error ? <FormAlert kind="error">{state.error}</FormAlert> : null}
        <Field label="E-mail" name="email" type="email" autoComplete="email" required
          defaultValue={state.values?.email} error={state.fieldErrors?.email} />
        <Field label="Mot de passe" name="password" type="password" autoComplete="new-password" required
          minLength={PROFILE_CONFIG.password.min} error={state.fieldErrors?.password}
          hint={`${PROFILE_CONFIG.password.min} caractères minimum, lettres et chiffres.`} />
        <SubmitButton pendingLabel="Création…"><UserPlus /> Créer mon compte</SubmitButton>
        <p className="text-center text-[13px] text-muted">
          Déjà inscrit ? <Link href="/login" className="font-medium text-primary hover:underline">Se connecter</Link>
        </p>
      </form>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState<FormState<"email">, FormData>(requestPasswordReset, {});
  if (state.message) return <FormAlert kind="success">{state.message}</FormAlert>;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <FormAlert kind="error">{state.error}</FormAlert> : null}
      <Field label="E-mail" name="email" type="email" autoComplete="email" required
        defaultValue={state.values?.email} error={state.fieldErrors?.email} />
      <SubmitButton pendingLabel="Envoi…">Recevoir un lien</SubmitButton>
      <p className="text-center text-[13px] text-muted">
        <Link href="/login" className="hover:text-fg">Retour à la connexion</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState<FormState<"password">, FormData>(updatePassword, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <FormAlert kind="error">{state.error}</FormAlert> : null}
      <Field label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" required
        error={state.fieldErrors?.password} hint={`${PROFILE_CONFIG.password.min} caractères minimum, lettres et chiffres.`} />
      <SubmitButton pendingLabel="Enregistrement…">Enregistrer</SubmitButton>
    </form>
  );
}

export function ProfileForm({
  countries, next, suggestedUsername,
}: { countries: Array<{ code: string; name: string }>; next: string; suggestedUsername?: string | null }) {
  const [state, action] = useActionState<FormState<"username" | "country">, FormData>(createProfile, {});
  const { min, max } = PROFILE_CONFIG.username;
  return (
    <form action={action} className="space-y-4" noValidate>
      {state.error ? <FormAlert kind="error">{state.error}</FormAlert> : null}
      <input type="hidden" name="next" value={next} />
      <Field label="Pseudo" name="username" autoComplete="username" required minLength={min} maxLength={max}
        pattern="[A-Za-z0-9_]+" defaultValue={state.values?.username ?? suggestedUsername ?? undefined} error={state.fieldErrors?.username}
        hint={`${min} à ${max} caractères : lettres sans accent, chiffres, _. Visible par tous.`} />
      <div className="space-y-1.5">
        <label htmlFor="country" className="block text-[13px] font-medium text-fg">Pays</label>
        <select
          id="country" name="country" required defaultValue={state.values?.country ?? ""}
          aria-invalid={state.fieldErrors?.country ? true : undefined}
          aria-describedby={state.fieldErrors?.country ? "country-error" : "country-hint"}
          className="h-9 w-full rounded-md border border-border bg-surface-sunken px-2.5 text-sm text-fg focus-visible:border-primary focus-visible:outline-none"
        >
          <option value="" disabled>Choisir un pays</option>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
        </select>
        {state.fieldErrors?.country ? (
          <p id="country-error" className="text-xs text-error">{state.fieldErrors.country}</p>
        ) : (
          <p id="country-hint" className="text-xs text-muted">Sert aux classements par pays.</p>
        )}
      </div>
      <SubmitButton pendingLabel="Création…">Créer mon profil</SubmitButton>
    </form>
  );
}
