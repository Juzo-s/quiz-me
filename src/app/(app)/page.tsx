import Link from "next/link";
import { CalendarClock, Play, Target, Users } from "lucide-react";
import { DynamicIcon } from "@/components/brand/icon";
import { FavoritesSection, RecentSection, RecommendedSection } from "@/components/home/personal-sections";
import { RandomPlayButton } from "@/components/home/random-play";
import { CardRail, QuizCard, Section } from "@/components/quiz/quiz-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { countThemesByCategory, listCategories, listThemes } from "@/lib/data";

export default async function HomePage() {
  const themes = await listThemes();
  const cards = themes.map((t) => ({
    id: t.id, slug: t.slug, name: t.name, visual: t.visual, questionCount: t.questionCount,
    category: { name: t.category.name }, categoryId: t.categoryId, isFeatured: t.isFeatured, popularity: t.popularity,
  }));
  const popular = [...cards].sort((a, b) => b.popularity - a.popularity).slice(0, 5);
  const newest = [...themes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
    .map((t) => cards.find((c) => c.id === t.id)!);
  const [categories, counts] = await Promise.all([listCategories(), countThemesByCategory()]);
  const featured = themes.find((t) => t.slug === "culture-generale") ?? themes[0];

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Prêt à jouer ?</h1>
          <p className="mt-1 text-sm text-muted">
            {themes.length} thèmes, 8 questions par partie, 10 secondes par question.
          </p>
        </div>
        <div className="flex gap-2">
          <RandomPlayButton slugs={themes.map((t) => t.slug)} />
          <Button asChild>
            <Link href={`/play/${featured.slug}`}>
              <Play /> Partie rapide
            </Link>
          </Button>
        </div>
      </div>

      <RecentSection themes={cards} />

      <Section
        title="Populaires"
        description="Ordre basé sur des données de démonstration"
        action={<Link href="/explore?sort=popular" className="text-[13px] text-muted hover:text-fg">Voir tout</Link>}
      >
        <CardRail>{popular.map((t) => <QuizCard key={t.id} theme={t} />)}</CardRail>
      </Section>

      <FavoritesSection themes={cards} />

      <Section
        title="Nouveaux quiz"
        action={<Link href="/explore?sort=new" className="text-[13px] text-muted hover:text-fg">Voir tout</Link>}
      >
        <CardRail>{newest.map((t) => <QuizCard key={t.id} theme={t} />)}</CardRail>
      </Section>

      <RecommendedSection themes={cards} />

      <Section title="Catégories">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/explore?category=${c.slug}`}
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-surface-hover"
            >
              <span className="flex size-8 items-center justify-center rounded-md bg-primary-soft text-primary">
                <DynamicIcon name={c.icon} className="size-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{c.name}</span>
                <span className="block text-xs text-muted">
                  {counts[c.id] ? `${counts[c.id]} thème${counts[c.id] > 1 ? "s" : ""}` : "Bientôt"}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <Section title="À venir sur Quiz Me">
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { icon: CalendarClock, title: "Événements", text: "Saisons et événements thématiques", phase: 5 },
            { icon: Target, title: "Missions", text: "Objectifs quotidiens et hebdomadaires", phase: 6 },
            { icon: Users, title: "Activité des amis", text: "Parties et records de tes amis", phase: 7 },
          ].map(({ icon: Icon, title, text, phase }) => (
            <div key={title} className="flex items-start gap-3 rounded-lg border border-border px-3 py-3">
              <Icon className="mt-0.5 size-4 text-subtle" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-fg">{title}</p>
                <p className="text-xs text-muted">{text}</p>
              </div>
              <Badge variant="outline">Phase {phase}</Badge>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
