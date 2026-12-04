"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowDownAZ, Clock, Flame, Heart, History, SearchX, X } from "lucide-react";
import { QuizCard, type QuizCardTheme } from "@/components/quiz/quiz-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { recentThemeIds, useHydrated, useLocalPlayer } from "@/lib/player/local-store";
import { normalize } from "@/lib/search";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

type T = QuizCardTheme & { categoryId: string; popularity: number; createdAt: string; shortDescription: string };
type Sort = "popular" | "new" | "alpha" | "recent";

const SORTS: { id: Sort; label: string; icon: typeof Flame }[] = [
  { id: "popular", label: "Populaires", icon: Flame },
  { id: "new", label: "Nouveautés", icon: Clock },
  { id: "alpha", label: "A → Z", icon: ArrowDownAZ },
  { id: "recent", label: "Joués récemment", icon: History },
];

const PAGE_SIZE = 20;

export function CatalogBrowser({ themes, categories }: { themes: T[]; categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const player = useLocalPlayer();

  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const sort = (SORTS.some((s) => s.id === params.get("sort")) ? params.get("sort") : "popular") as Sort;
  const favoritesOnly = params.get("favorites") === "1";
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [draft, setDraft] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    // URL changed from elsewhere (e.g. header search): sync the field.
    setPrevQ(q);
    setDraft(q);
  }

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setLimit(PAGE_SIZE);
    router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
  };

  const results = useMemo(() => {
    const nq = normalize(draft.trim());
    const cat = categories.find((c) => c.slug === category);
    const recent = recentThemeIds(player, 1000);
    let list = themes.filter(
      (t) =>
        (!cat || t.categoryId === cat.id) &&
        (!favoritesOnly || player.favorites.includes(t.slug)) &&
        (!nq || normalize(t.name).includes(nq) || normalize(t.category.name).includes(nq) || normalize(t.shortDescription).includes(nq)),
    );
    if (sort === "recent") list = list.filter((t) => recent.includes(t.id));
    return [...list].sort((a, b) => {
      switch (sort) {
        case "new": return b.createdAt.localeCompare(a.createdAt);
        case "alpha": return a.name.localeCompare(b.name, "fr");
        case "recent": return recent.indexOf(a.id) - recent.indexOf(b.id);
        default: return b.popularity - a.popularity;
      }
    });
  }, [themes, categories, draft, category, sort, favoritesOnly, player]);

  const hasFilters = Boolean(draft || category || favoritesOnly || sort === "recent");

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Input
          type="search"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          onBlur={() => draft !== q && update({ q: draft.trim() || null })}
          onKeyDown={(e) => e.key === "Enter" && update({ q: draft.trim() || null })}
          placeholder="Filtrer les thèmes…"
          aria-label="Filtrer les thèmes"
          className="lg:max-w-xs"
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Trier">
          {SORTS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => update({ sort: id === "popular" ? null : id })}
              aria-pressed={sort === id}
              className={cn(
                "flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors [&_svg]:size-3.5",
                sort === id ? "border-primary/50 bg-primary-soft text-fg" : "border-border text-muted hover:text-fg",
              )}
            >
              <Icon /> {label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => update({ favorites: favoritesOnly ? null : "1" })}
            aria-pressed={favoritesOnly}
            className={cn(
              "flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors [&_svg]:size-3.5",
              favoritesOnly ? "border-primary/50 bg-primary-soft text-fg" : "border-border text-muted hover:text-fg",
            )}
          >
            <Heart /> Favoris
          </button>
        </div>
      </div>

      <div className="qm-scroll -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Catégories">
        <CategoryChip active={!category} onClick={() => update({ category: null })}>Toutes</CategoryChip>
        {categories.map((c) => (
          <CategoryChip key={c.id} active={category === c.slug} onClick={() => update({ category: category === c.slug ? null : c.slug })}>
            {c.name}
          </CategoryChip>
        ))}
      </div>

      <div className="flex items-center justify-between text-[13px] text-muted">
        <span aria-live="polite">
          {results.length} thème{results.length > 1 ? "s" : ""}
        </span>
        {hasFilters && (
          <button
            type="button"
            className="flex cursor-pointer items-center gap-1 hover:text-fg"
            onClick={() => {
              setDraft("");
              router.replace(pathname, { scroll: false });
            }}
          >
            <X className="size-3.5" /> Réinitialiser
          </button>
        )}
      </div>

      {(favoritesOnly || sort === "recent") && !hydrated ? null : results.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={favoritesOnly ? "Aucun favori ici" : sort === "recent" ? "Aucun thème joué" : "Aucun thème ne correspond"}
          description={
            favoritesOnly
              ? "Ajoute des thèmes en favori avec le cœur sur leur carte."
              : sort === "recent"
                ? "Joue une partie pour retrouver tes thèmes ici."
                : "Essaie un autre mot-clé ou une autre catégorie. De nouveaux thèmes sont ajoutés régulièrement."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {results.slice(0, limit).map((t) => <QuizCard key={t.id} theme={t} />)}
          </div>
          {results.length > limit && (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                Afficher plus ({results.length - limit} restants)
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CategoryChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 text-[13px] transition-colors",
        active ? "border-fg bg-fg text-bg" : "border-border text-muted hover:border-border-strong hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}
