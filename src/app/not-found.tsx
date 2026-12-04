import Link from "next/link";
import { Compass } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <h1 className="mt-4 text-xl font-semibold">Page introuvable</h1>
      <p className="max-w-sm text-sm text-muted">Ce thème ou cette page n&apos;existe pas, ou n&apos;est plus publié.</p>
      <Button asChild><Link href="/explore"><Compass /> Explorer les thèmes</Link></Button>
    </div>
  );
}
