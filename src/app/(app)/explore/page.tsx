import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/explore/catalog-browser";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories, listThemes } from "@/lib/data";

export const metadata: Metadata = { title: "Explorer" };

export default async function ExplorePage() {
  const [allThemes, categories] = await Promise.all([listThemes(), listCategories()]);
  const themes = allThemes.map((t) => ({
    id: t.id, slug: t.slug, name: t.name, visual: t.visual, questionCount: t.questionCount,
    category: { name: t.category.name }, categoryId: t.categoryId, popularity: t.popularity,
    createdAt: t.createdAt, shortDescription: t.shortDescription,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Explorer</h1>
        <p className="mt-1 text-sm text-muted">Tous les thèmes, par catégorie.</p>
      </div>
      <Suspense fallback={<CatalogSkeleton />}>
        <CatalogBrowser themes={themes} categories={categories} />
      </Suspense>
    </div>
  );
}

function CatalogSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-9 w-full max-w-xs" />
      <div className="flex gap-1.5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-8 w-24 rounded-full" />)}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="aspect-[4/3.6]" />)}
      </div>
    </div>
  );
}
