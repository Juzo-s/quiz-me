"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminResult } from "@/lib/admin/actions";
import { saveQuestionAction } from "@/lib/admin/question-actions";
import { QUESTION_RULES, STATUS_LABEL, STATUSES, validateDraft, type QuestionDraft } from "@/lib/admin/questions";
import { DIFFICULTIES, type ContentStatus } from "@/lib/types";
import { cn, DIFFICULTY_LABEL } from "@/lib/utils";
import { ResultLine } from "./question-controls";

const field = "space-y-1.5";
const label = "text-[13px] font-medium";
const control =
  "w-full rounded-md border border-border bg-surface-sunken px-3 py-2 text-sm text-fg placeholder:text-subtle focus-visible:border-primary focus-visible:outline-none";

/** Create or edit one question. The server validates again on save. */
export function QuestionForm({
  initial, themes, version,
}: {
  initial: QuestionDraft;
  themes: Array<{ id: string; name: string; status: ContentStatus }>;
  version: number | null;
}) {
  const router = useRouter();
  const [d, setD] = useState<QuestionDraft>(initial);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<AdminResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const set = <K extends keyof QuestionDraft>(k: K, v: QuestionDraft[K]) => setD((x) => ({ ...x, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateDraft(d);
    setErrors(check.errors);
    if (!check.draft) return;
    start(async () => {
      const r = await saveQuestionAction({ ...d, options: [...d.options] }).catch(() => ({ ok: false, message: "Erreur, réessaie." }) as AdminResult & { id?: string });
      setResult(r);
      if (r.ok && r.id && !d.id) router.replace(`/admin/questions/edit?id=${r.id}&created=1`);
      else if (r.ok) router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-5">
      <Link href={`/admin/questions?theme=${d.themeId}`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ArrowLeft className="size-3.5" /> Questions du thème
      </Link>
      <div className="flex flex-wrap items-baseline gap-2">
        <h2 className="text-lg font-semibold">{d.id ? "Modifier la question" : "Nouvelle question"}</h2>
        {version !== null && <span className="text-xs text-muted">version {version}</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={field}>
          <label htmlFor="q-theme" className={label}>Thème</label>
          <select id="q-theme" className={control} value={d.themeId} onChange={(e) => set("themeId", e.target.value)}>
            {themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
        <div className={field}>
          <label htmlFor="q-diff" className={label}>Difficulté</label>
          <select id="q-diff" className={control} value={d.difficulty} onChange={(e) => set("difficulty", e.target.value as QuestionDraft["difficulty"])}>
            {DIFFICULTIES.map((x) => <option key={x} value={x}>{DIFFICULTY_LABEL[x]}</option>)}
          </select>
        </div>
        <div className={field}>
          <label htmlFor="q-status" className={label}>Statut</label>
          <select id="q-status" className={control} value={d.status} onChange={(e) => set("status", e.target.value as ContentStatus)}>
            {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
          </select>
        </div>
      </div>

      <div className={field}>
        <label htmlFor="q-prompt" className={label}>Question</label>
        <textarea
          id="q-prompt"
          className={cn(control, "min-h-20")}
          value={d.prompt}
          maxLength={QUESTION_RULES.promptMax}
          onChange={(e) => set("prompt", e.target.value)}
          required
        />
        <p className="text-right text-xs tabular-nums text-subtle">{d.prompt.length} / {QUESTION_RULES.promptMax}</p>
      </div>

      <fieldset className="space-y-2">
        <legend className={label}>Réponses <span className="font-normal text-muted">(coche la bonne)</span></legend>
        {d.options.map((o, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
              name="correct"
              aria-label={`Réponse ${i + 1} correcte`}
              checked={d.correctIndex === i}
              onChange={() => set("correctIndex", i)}
              className="size-4 accent-success"
            />
            <Input
              value={o}
              maxLength={QUESTION_RULES.optionMax}
              onChange={(e) => {
                const next = [...d.options] as QuestionDraft["options"];
                next[i] = e.target.value;
                set("options", next);
              }}
              aria-label={`Réponse ${i + 1}`}
              className={cn(d.correctIndex === i && "border-success")}
              required
            />
          </div>
        ))}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={field}>
          <label htmlFor="q-source" className={label}>Source</label>
          <Input id="q-source" value={d.source} maxLength={QUESTION_RULES.sourceMax} onChange={(e) => set("source", e.target.value)} placeholder="Ouvrage, site officiel…" required />
        </div>
        <div className={field}>
          <label htmlFor="q-sub" className={label}>Sous-catégorie <span className="font-normal text-muted">(facultatif)</span></label>
          <Input id="q-sub" value={d.subcategory} maxLength={QUESTION_RULES.subcategoryMax} onChange={(e) => set("subcategory", e.target.value)} />
        </div>
      </div>

      <div className={field}>
        <label htmlFor="q-expl" className={label}>Explication <span className="font-normal text-muted">(montrée après la réponse, facultatif)</span></label>
        <textarea id="q-expl" className={cn(control, "min-h-16")} value={d.explanation} maxLength={QUESTION_RULES.explanationMax} onChange={(e) => set("explanation", e.target.value)} />
      </div>

      {errors.length > 0 && (
        <ul className="space-y-0.5 text-[13px] text-error" role="alert">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Check />} {d.id ? "Enregistrer" : "Créer la question"}
        </Button>
        <ResultLine result={result} />
      </div>
      {d.id && (
        <p className="text-xs text-subtle">
          Modifier le texte, les réponses ou la difficulté crée une nouvelle version. Les parties déjà jouées gardent la version d&apos;origine.
        </p>
      )}
    </form>
  );
}
