import { NextResponse, type NextRequest } from "next/server";
import { createSessionClient, getAdminClient } from "@/lib/supabase/server";
import { oauthErrorKind } from "@/lib/auth/providers";
import { safeNextPath } from "@/lib/auth/validation";

/**
 * GET /auth/callback?code=…&next=… — target of the e-mail links (sign-up
 * confirmation, password reset) and of social sign-in (Google, Discord, X).
 * Exchanges the one-time code for a session. A new account without a profile
 * goes to onboarding first.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"), "/");

  const providerError = url.searchParams.get("error");
  if (providerError && !code) {
    return NextResponse.redirect(new URL(`/login?error=${oauthErrorKind(providerError)}`, url.origin));
  }

  if (code) {
    const supabase = await createSessionClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      return NextResponse.redirect(new URL(await destination(data.user.id, next), url.origin));
    }
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}

/** Where to land after the session is open. */
async function destination(userId: string, next: string): Promise<string> {
  if (next.startsWith("/onboarding") || next.startsWith("/reset-password")) return next;
  try {
    const { data, error } = await getAdminClient().from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!error && !data) return `/onboarding?next=${encodeURIComponent(next)}`;
  } catch (err) {
    console.error("auth callback profile check", err);
  }
  return next;
}
