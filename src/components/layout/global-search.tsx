"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { Kbd } from "@/components/ui/kbd";
import { normalize } from "@/lib/search";
import type { ThemeVisual } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface SearchEntry {
  slug: string;
  name: string;
  category: string;
  visual: ThemeVisual;
}

export function GlobalSearch({ entries }: { entries: SearchEntry[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return entries
      .filter((e) => normalize(e.name).includes(q) || normalize(e.category).includes(q))
      .slice(0, 6);
  }, [entries, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.closest("input, textarea, [contenteditable=true]");
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[active];
      go(r ? `/quiz/${r.slug}` : `/explore?q=${encodeURIComponent(query.trim())}`);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  const showPanel = open && query.trim().length > 0;

  return (
    <div className="relative w-full max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-label="Rechercher un quiz"
        placeholder="Rechercher un quiz…"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-md border border-border bg-surface-sunken pl-9 pr-10 text-sm text-fg placeholder:text-subtle focus-visible:border-primary focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <Kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 sm:inline-flex">/</Kbd>

      {showPanel && (
        <div
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-lg border border-border bg-surface p-1 shadow-card animate-fade-in"
        >
          {results.map((r, i) => (
            <button
              key={r.slug}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => go(`/quiz/${r.slug}`)}
              className={cn("flex w-full cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-left", i === active && "bg-surface-hover")}
            >
              <ThemeCover visual={r.visual} name={r.name} size="tile" className="size-8 rounded-md" />
              <span className="min-w-0">
                <span className="block truncate text-sm text-fg">{r.name}</span>
                <span className="block text-xs text-muted">{r.category}</span>
              </span>
            </button>
          ))}
          <button
            role="option"
            aria-selected={active === results.length}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(results.length)}
            onClick={() => go(`/explore?q=${encodeURIComponent(query.trim())}`)}
            className={cn(
              "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-[13px] text-muted",
              active === results.length && "bg-surface-hover text-fg",
            )}
          >
            <Search className="size-3.5" />
            {results.length ? "Voir tous les résultats" : "Aucun thème trouvé — chercher dans le catalogue"} pour « {query.trim()} »
          </button>
        </div>
      )}
    </div>
  );
}
