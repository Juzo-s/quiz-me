"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { ArrowLeft, Download, FileText, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { importQuestionsAction, type ImportResult } from "@/lib/admin/question-actions";
import { CSV_TEMPLATE, JSON_TEMPLATE, QUESTION_RULES } from "@/lib/admin/questions";
import type { ContentStatus } from "@/lib/types";
import { cn, DIFFICULTY_LABEL } from "@/lib/utils";
import { ResultLine } from "./question-controls";

const control =
  "w-full rounded-md border border-border bg-surface-sunken px-3 py-2 text-sm text-fg placeholder:text-subtle focus-visible:border-primary focus-visible:outline-none";

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Paste or pick a CSV / JSON file, check it, then import the valid rows. */
export function QuestionImport({ themeId, themeName }: { themeId: string; themeName: string }) {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<ContentStatus>("draft");
  const [checked, setChecked] = useState<ImportResult | null>(null);
  const [done, setDone] = useState<ImportResult | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const run = (dryRun: boolean) =>
    start(async () => {
      const r = await importQuestionsAction(themeId, text, status, dryRun).catch(
        (): ImportResult => ({ ok: false, message: "Erreur, réessaie." }),
      );
      if (dryRun) {
        setChecked(r);
        setDone(null);
      } else {
        setDone(r);
        if (r.ok) {
          setChecked(null);
          setText("");
          setFileName(null);
        }
      }
    });

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > QUESTION_RULES.importMaxBytes) {
      setChecked({ ok: false, message: "Fichier trop gros (1 Mo maximum)." });
      return;
    }
    setFileName(f.name);
    setText(await f.text());
    setChecked(null);
    setDone(null);
  };

  const report = checked?.report;
  return (
    <div className="max-w-3xl space-y-5">
      <Link href={`/admin/questions?theme=${themeId}`} className="inline-flex items-center gap-1 text-[13px] text-muted hover:text-fg">
        <ArrowLeft className="size-3.5" /> Questions du thème
      </Link>
      <div>
        <h2 className="text-lg font-semibold">Importer des questions · {themeName}</h2>
        <p className="mt-1 text-[13px] text-muted">
          CSV (séparateur ; ou ,) ou JSON, {QUESTION_RULES.importMaxRows} questions maximum. Colonnes : difficulté, question, bonne réponse,
          trois mauvaises réponses, source, explication et sous-catégorie (facultatives). Les doublons et les lignes invalides sont refusés, le reste est importé.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={() => download("modele-questions.csv", CSV_TEMPLATE, "text/csv")}><Download /> Modèle CSV</Button>
          <Button size="sm" variant="ghost" onClick={() => download("modele-questions.json", JSON_TEMPLATE, "application/json")}><Download /> Modèle JSON</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input ref={input} type="file" accept=".csv,.json,text/csv,application/json" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <Button variant="secondary" onClick={() => input.current?.click()}><FileText /> Choisir un fichier</Button>
        {fileName && <span className="truncate text-[13px] text-muted">{fileName}</span>}
      </div>
      <textarea
        className={cn(control, "min-h-48 font-mono text-xs")}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setChecked(null);
        }}
        placeholder="…ou colle ici le contenu du fichier"
        aria-label="Contenu à importer"
        spellCheck={false}
      />

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-[13px]">
          Importer en
          <select className={cn(control, "w-auto py-1.5")} value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)}>
            <option value="draft">Brouillon</option>
            <option value="published">Publiée</option>
          </select>
        </label>
        <Button variant="secondary" disabled={pending || !text.trim()} onClick={() => run(true)}>
          {pending && !report ? <Loader2 className="animate-spin" /> : null} Vérifier
        </Button>
        <Button disabled={pending || !report || report.validCount === 0} onClick={() => run(false)}>
          {pending && report ? <Loader2 className="animate-spin" /> : <Upload />} Importer {report ? report.validCount : ""} question{report && report.validCount > 1 ? "s" : ""}
        </Button>
      </div>

      <ResultLine result={done ?? checked} />

      {report && report.valid.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Aperçu</h3>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface text-[13px]">
            {report.valid.map((q, i) => (
              <li key={i} className="px-3 py-2">
                <p>{q.prompt}</p>
                <p className="text-xs text-muted">{DIFFICULTY_LABEL[q.difficulty]} · Réponse : {q.options[q.correctIndex]} · Source : {q.source}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report && report.errors.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-error">Lignes refusées ({report.errors.length})</h3>
          <ul className="divide-y divide-border rounded-lg border border-border bg-surface text-[13px]">
            {report.errors.map((e) => (
              <li key={e.line} className="px-3 py-2">
                <p className="text-xs text-muted">{report.format === "csv" ? "Ligne" : "Question"} {e.line}{e.prompt && <> · {e.prompt.slice(0, 80)}</>}</p>
                <p className="text-error">{e.messages.join(" ")}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
