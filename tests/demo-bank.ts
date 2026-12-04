import { DEMO_THEMES } from "@/data/demo/catalog";
import { DEMO_QUESTIONS } from "@/data/demo/questions";

/** Synchronous access to the demo seed for unit tests (the repository is async). */
export const getQuestionBank = (themeId: string) =>
  DEMO_QUESTIONS.filter((q) => q.themeId === themeId && q.status === "published");
export const listThemes = () => DEMO_THEMES.filter((t) => t.status === "published");
