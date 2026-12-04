import "server-only";
import type { Question } from "@/lib/types";
import { getAdminClient } from "@/lib/supabase/server";
import { mapQuestion, type QuestionRow } from "./rows";

export async function loadQuestionBank(themeId: string): Promise<Question[]> {
  const { data, error } = await getAdminClient()
    .from("questions")
    .select("id, theme_id, subcategory, prompt, difficulty, image_url, explanation, source, locale, status, version, created_at, updated_at, question_options (id, position, text, is_correct)")
    .eq("theme_id", themeId)
    .eq("status", "published");
  if (error) throw new Error(`Lecture des questions impossible : ${error.message}`);
  return (data as QuestionRow[]).map(mapQuestion).filter((q): q is Question => q !== null);
}
