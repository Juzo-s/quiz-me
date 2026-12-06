import { Suspense } from "react";
import { Header } from "@/components/layout/header";
import { RestrictionNotice } from "@/components/layout/restriction-notice";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { getAccountSummary } from "@/lib/auth/session";
import { listThemes } from "@/lib/data";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the account menu streams in behind its own Suspense boundary.
  const account = getAccountSummary();
  const searchEntries = (await listThemes()).map((t) => ({
    slug: t.slug,
    name: t.name,
    category: t.category.name,
    visual: t.visual,
  }));

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg">
        Aller au contenu
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header searchEntries={searchEntries} account={account} />
        <main id="main" className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12">
          <Suspense>
            <RestrictionNotice account={account} />
          </Suspense>
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
