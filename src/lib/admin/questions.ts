import { DIFFICULTIES, type ContentStatus, type Difficulty } from "@/lib/types";

/**
 * Question back-office: rules, validation and CSV / JSON import parsing.
 * Pure and client-safe (the form shows the same errors the server enforces).
 */

export const QUESTION_RULES = {
  promptMin: 5,
  promptMax: 300,
  optionMax: 120,
  sourceMax: 300,
  explanationMax: 500,
  subcategoryMax: 60,
  importMaxRows: 500,
  importMaxBytes: 1_000_000,
  pageSize: 50,
} as const;

export const STATUSES: readonly ContentStatus[] = ["draft", "published", "archived"];

export const STATUS_LABEL: Record<ContentStatus, string> = {
  draft: "Brouillon",
  published: "Publiée",
  archived: "Désactivée",
};

/** A question as edited in the back-office. Option 0..3, `correctIndex` points at the right one. */
export interface QuestionDraft {
  id?: string;
  themeId: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  difficulty: Difficulty;
  explanation: string;
  source: string;
  subcategory: string;
  status: ContentStatus;
}

/** Used to spot duplicates: case, accents, punctuation and spacing are ignored. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const DIFFICULTY_ALIASES: Record<string, Difficulty> = {
  easy: "easy", facile: "easy", e: "easy", f: "easy", "1": "easy",
  medium: "medium", moyen: "medium", moyenne: "medium", m: "medium", "2": "medium",
  hard: "hard", difficile: "hard", h: "hard", d: "hard", "3": "hard",
  expert: "expert", x: "expert", "4": "expert",
};

export function parseDifficulty(raw: unknown): Difficulty | null {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  return DIFFICULTY_ALIASES[normalizeText(String(raw))] ?? null;
}

const STATUS_ALIASES: Record<string, ContentStatus> = {
  draft: "draft", brouillon: "draft",
  published: "published", publiee: "published", publie: "published",
  archived: "archived", desactivee: "archived", desactive: "archived", archivee: "archived",
};

export function parseStatus(raw: unknown): ContentStatus | null {
  return typeof raw === "string" ? (STATUS_ALIASES[normalizeText(raw)] ?? null) : null;
}

const clean = (v: unknown) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : typeof v === "number" ? String(v) : "");

/** Checks one question. Returns the cleaned draft, or the list of problems (in French). */
export function validateDraft(input: {
  id?: unknown;
  themeId: unknown;
  prompt: unknown;
  options: unknown;
  correctIndex: unknown;
  difficulty: unknown;
  explanation?: unknown;
  source: unknown;
  subcategory?: unknown;
  status: unknown;
}): { draft: QuestionDraft | null; errors: string[] } {
  const R = QUESTION_RULES;
  const errors: string[] = [];
  const prompt = clean(input.prompt);
  const options = Array.isArray(input.options) ? input.options.map(clean) : [];
  const correctIndex = Number(input.correctIndex);
  const difficulty = parseDifficulty(input.difficulty);
  const status = typeof input.status === "string" && (STATUSES as string[]).includes(input.status) ? (input.status as ContentStatus) : parseStatus(input.status);
  const source = clean(input.source);
  const explanation = clean(input.explanation);
  const subcategory = clean(input.subcategory);
  const themeId = clean(input.themeId);

  if (!themeId) errors.push("Thème manquant.");
  if (prompt.length < R.promptMin || prompt.length > R.promptMax) {
    errors.push(`La question doit faire entre ${R.promptMin} et ${R.promptMax} caractères.`);
  }
  if (options.length !== 4) errors.push("Il faut exactement 4 réponses.");
  else {
    if (options.some((o) => o.length === 0)) errors.push("Une réponse est vide.");
    if (options.some((o) => o.length > R.optionMax)) errors.push(`Une réponse dépasse ${R.optionMax} caractères.`);
    const norm = options.map(normalizeText);
    if (new Set(norm).size !== 4) errors.push("Deux réponses sont identiques.");
  }
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) errors.push("Bonne réponse non indiquée.");
  if (!difficulty) errors.push(`Difficulté inconnue (attendu : ${DIFFICULTIES.join(", ")} ou facile, moyen, difficile, expert).`);
  if (!status) errors.push("Statut inconnu.");
  if (!source) errors.push("Source manquante.");
  else if (source.length > R.sourceMax) errors.push(`Source trop longue (${R.sourceMax} caractères max).`);
  if (explanation.length > R.explanationMax) errors.push(`Explication trop longue (${R.explanationMax} caractères max).`);
  if (subcategory.length > R.subcategoryMax) errors.push(`Sous-catégorie trop longue (${R.subcategoryMax} caractères max).`);

  if (errors.length) return { draft: null, errors };
  return {
    draft: {
      id: typeof input.id === "string" && input.id ? input.id : undefined,
      themeId,
      prompt,
      options: options as QuestionDraft["options"],
      correctIndex,
      difficulty: difficulty!,
      explanation,
      source,
      subcategory,
      status: status!,
    },
    errors,
  };
}

/* ------------------------------------------------------------------ */
/* Import                                                               */
/* ------------------------------------------------------------------ */

/** Column names accepted in CSV headers and JSON keys (accents, case and spaces ignored). */
const FIELD_ALIASES: Record<string, string> = {
  difficulte: "difficulty", difficulty: "difficulty", niveau: "difficulty",
  question: "prompt", prompt: "prompt", enonce: "prompt",
  bonne_reponse: "correct", correct: "correct", answer: "correct", reponse: "correct",
  mauvaise_1: "wrong1", mauvaise_reponse_1: "wrong1", wrong_1: "wrong1", wrong1: "wrong1",
  mauvaise_2: "wrong2", mauvaise_reponse_2: "wrong2", wrong_2: "wrong2", wrong2: "wrong2",
  mauvaise_3: "wrong3", mauvaise_reponse_3: "wrong3", wrong_3: "wrong3", wrong3: "wrong3",
  mauvaises: "wrong", mauvaises_reponses: "wrong", wrong: "wrong",
  source: "source", sources: "source",
  explication: "explanation", explanation: "explanation",
  sous_categorie: "subcategory", subcategory: "subcategory",
};

const fieldOf = (key: string) => FIELD_ALIASES[normalizeText(key).replace(/ /g, "_")] ?? null;

export interface ImportRow {
  /** Line in the file (CSV) or position in the array (JSON), from 1. */
  line: number;
  fields: Record<string, unknown>;
}

/** Splits CSV text into rows of cells. Handles quotes, "" escapes and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const firstLine = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = [";", "\t", ","].map((c) => ({ c, n: firstLine.split(c).length })).sort((a, b) => b.n - a.n)[0].c;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

/** Reads a CSV or JSON import into raw rows. `error` is set when the file itself can't be read. */
export function parseImport(text: string): { format: "csv" | "json"; rows: ImportRow[]; error?: string } {
  const trimmed = text.replace(/^﻿/, "").trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    let data: unknown;
    try {
      data = JSON.parse(trimmed);
    } catch {
      return { format: "json", rows: [], error: "JSON invalide : vérifie les virgules et les guillemets." };
    }
    const list = Array.isArray(data) ? data : Array.isArray((data as { questions?: unknown }).questions) ? (data as { questions: unknown[] }).questions : null;
    if (!list) return { format: "json", rows: [], error: "Le JSON doit être une liste de questions." };
    const rows = list.map((item, i) => {
      const fields: Record<string, unknown> = {};
      if (item && typeof item === "object") {
        for (const [k, v] of Object.entries(item)) {
          const f = fieldOf(k);
          if (f) fields[f] = v;
        }
      }
      return { line: i + 1, fields };
    });
    return { format: "json", rows };
  }

  const table = parseCsv(trimmed);
  if (table.length < 2) return { format: "csv", rows: [], error: "Le CSV doit avoir une ligne d'en-tête puis au moins une question." };
  const header = table[0].map(fieldOf);
  const missing = ["difficulty", "prompt", "correct", "wrong1", "wrong2", "wrong3", "source"].filter((f) => !header.includes(f));
  if (missing.length) return { format: "csv", rows: [], error: `Colonnes manquantes : ${missing.join(", ")}. Utilise le modèle.` };
  const rows = table.slice(1).map((cells, i) => {
    const fields: Record<string, unknown> = {};
    header.forEach((f, j) => {
      if (f) fields[f] = cells[j] ?? "";
    });
    return { line: i + 2, fields };
  });
  return { format: "csv", rows };
}

export interface ImportReport {
  format: "csv" | "json";
  valid: QuestionDraft[];
  errors: Array<{ line: number; prompt: string; messages: string[] }>;
  /** Set when the whole file is rejected. */
  fileError?: string;
}

/**
 * Validates an import for one theme. Duplicates of an existing question of the
 * theme (`existingPrompts`, normalised) or of an earlier row are rejected.
 */
export function validateImport(
  text: string,
  opts: { themeId: string; status: ContentStatus; existingPrompts: ReadonlySet<string> },
): ImportReport {
  if (text.length > QUESTION_RULES.importMaxBytes) {
    return { format: "csv", valid: [], errors: [], fileError: "Fichier trop gros (1 Mo maximum)." };
  }
  const parsed = parseImport(text);
  if (parsed.error) return { format: parsed.format, valid: [], errors: [], fileError: parsed.error };
  if (parsed.rows.length === 0) return { format: parsed.format, valid: [], errors: [], fileError: "Aucune question trouvée." };
  if (parsed.rows.length > QUESTION_RULES.importMaxRows) {
    return { format: parsed.format, valid: [], errors: [], fileError: `Trop de questions (${QUESTION_RULES.importMaxRows} maximum par import).` };
  }

  const seen = new Set(opts.existingPrompts);
  const valid: QuestionDraft[] = [];
  const errors: ImportReport["errors"] = [];
  for (const { line, fields } of parsed.rows) {
    const wrong = Array.isArray(fields.wrong) ? fields.wrong : [fields.wrong1, fields.wrong2, fields.wrong3];
    const { draft, errors: messages } = validateDraft({
      themeId: opts.themeId,
      prompt: fields.prompt,
      options: [fields.correct, ...wrong],
      correctIndex: 0,
      difficulty: fields.difficulty,
      explanation: fields.explanation,
      source: fields.source,
      subcategory: fields.subcategory,
      status: opts.status,
    });
    const prompt = clean(fields.prompt);
    if (!draft) {
      errors.push({ line, prompt, messages });
      continue;
    }
    const key = normalizeText(draft.prompt);
    if (seen.has(key)) {
      errors.push({ line, prompt, messages: ["Doublon : cette question existe déjà dans le thème ou plus haut dans le fichier."] });
      continue;
    }
    seen.add(key);
    valid.push(draft);
  }
  return { format: parsed.format, valid, errors };
}

/** Template offered for download in the import page. */
export const CSV_TEMPLATE =
  "difficulte;question;bonne_reponse;mauvaise_1;mauvaise_2;mauvaise_3;source;explication;sous_categorie\n" +
  'facile;"Quelle est la capitale de l\'Italie ?";Rome;Milan;Naples;Turin;"Encyclopédie Larousse";"Rome est la capitale depuis 1871.";Europe\n';

export const JSON_TEMPLATE = JSON.stringify(
  [
    {
      difficulte: "facile",
      question: "Quelle est la capitale de l'Italie ?",
      bonne_reponse: "Rome",
      mauvaises: ["Milan", "Naples", "Turin"],
      source: "Encyclopédie Larousse",
      explication: "Rome est la capitale depuis 1871.",
      sous_categorie: "Europe",
    },
  ],
  null,
  2,
);
