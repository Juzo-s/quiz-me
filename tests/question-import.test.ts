import { describe, expect, it } from "vitest";
import { normalizeText, parseCsv, parseImport, validateDraft, validateImport, CSV_TEMPLATE, JSON_TEMPLATE } from "@/lib/admin/questions";

const base = {
  themeId: "th-x",
  prompt: "Quelle est la capitale de l'Italie ?",
  options: ["Rome", "Milan", "Naples", "Turin"],
  correctIndex: 0,
  difficulty: "facile",
  source: "Larousse",
  status: "published",
};

describe("question validation", () => {
  it("accepts a clean question and normalises French difficulty names", () => {
    const { draft, errors } = validateDraft(base);
    expect(errors).toEqual([]);
    expect(draft).toMatchObject({ difficulty: "easy", status: "published", options: ["Rome", "Milan", "Naples", "Turin"] });
  });

  it("rejects missing source, duplicate answers, bad difficulty and short prompts", () => {
    const { draft, errors } = validateDraft({ ...base, prompt: "Hm", options: ["Rome", "rome", "Naples", "Turin"], difficulty: "ultra", source: " " });
    expect(draft).toBeNull();
    expect(errors.join(" ")).toMatch(/entre 5 et 300/);
    expect(errors.join(" ")).toMatch(/identiques/);
    expect(errors.join(" ")).toMatch(/Difficulté inconnue/);
    expect(errors.join(" ")).toMatch(/Source manquante/);
  });

  it("ignores case, accents and punctuation when comparing prompts", () => {
    expect(normalizeText("Qui a peint « La Joconde » ?")).toBe(normalizeText("qui a peint la joconde"));
  });
});

describe("question import", () => {
  it("parses CSV with ; separators, quotes and line breaks in quotes", () => {
    const rows = parseCsv('a;b\n"x;1";"multi\nline ""quoted"""\n');
    expect(rows).toEqual([["a", "b"], ["x;1", 'multi\nline "quoted"']]);
  });

  it("reads the CSV and JSON templates", () => {
    for (const text of [CSV_TEMPLATE, JSON_TEMPLATE]) {
      const r = validateImport(text, { themeId: "th-x", status: "draft", existingPrompts: new Set() });
      expect(r.fileError).toBeUndefined();
      expect(r.errors).toEqual([]);
      expect(r.valid).toHaveLength(1);
      expect(r.valid[0]).toMatchObject({ difficulty: "easy", options: ["Rome", "Milan", "Naples", "Turin"], correctIndex: 0, status: "draft", subcategory: "Europe" });
    }
  });

  it("refuses a CSV without the required columns", () => {
    expect(parseImport("question,reponse\nA,B").error).toMatch(/Colonnes manquantes/);
  });

  it("reports invalid lines and duplicates but keeps the valid ones", () => {
    const csv = [
      "difficulty,prompt,correct,wrong_1,wrong_2,wrong_3,source",
      "easy,Combien de côtés a un triangle ?,3,4,5,6,Manuel de maths",
      "easy,Combien de cotes a un triangle,3,4,5,6,Manuel de maths",
      "expert,Question déjà en base ?,A,B,C,D,Source",
      "moyen,Sans source ici ?,A,B,C,D,",
    ].join("\n");
    const r = validateImport(csv, { themeId: "th-x", status: "published", existingPrompts: new Set([normalizeText("Question déjà en base ?")]) });
    expect(r.valid).toHaveLength(1);
    expect(r.errors.map((e) => e.line)).toEqual([3, 4, 5]);
    expect(r.errors[0].messages[0]).toMatch(/Doublon/);
    expect(r.errors[2].messages.join(" ")).toMatch(/Source/);
  });

  it("rejects invalid JSON and oversize imports", () => {
    expect(validateImport("[{", { themeId: "t", status: "draft", existingPrompts: new Set() }).fileError).toMatch(/JSON invalide/);
    const many = JSON.stringify(Array.from({ length: 501 }, (_, i) => ({ question: `Question ${i} ?`, bonne_reponse: "a", mauvaises: ["b", "c", "d"], difficulte: "facile", source: "s" })));
    expect(validateImport(many, { themeId: "t", status: "draft", existingPrompts: new Set() }).fileError).toMatch(/500 maximum/);
  });
});
