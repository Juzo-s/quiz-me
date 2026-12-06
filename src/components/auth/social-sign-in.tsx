"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInWithProvider } from "@/lib/auth/actions";
import type { OAuthProviderInfo } from "@/lib/auth/providers";

/** "Continuer avec …" buttons. Renders nothing when no provider is enabled. */
export function SocialSignIn({ providers, next = "/" }: { providers: OAuthProviderInfo[]; next?: string }) {
  if (providers.length === 0) return null;
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {providers.map((p) => (
          <form key={p.id} action={signInWithProvider}>
            <input type="hidden" name="provider" value={p.id} />
            <input type="hidden" name="next" value={next} />
            <ProviderButton label={p.label} />
          </form>
        ))}
      </div>
      <div className="flex items-center gap-3 text-xs text-subtle" aria-hidden>
        <span className="h-px flex-1 bg-border" />
        ou avec ton e-mail
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}

function ProviderButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" className="w-full" disabled={pending} aria-busy={pending}>
      {pending ? <Loader2 className="animate-spin" /> : null}
      Continuer avec {label}
    </Button>
  );
}
