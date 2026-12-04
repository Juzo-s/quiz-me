import { describe, expect, it } from "vitest";
import { buildSeedSql } from "@/data/demo/seed-sql";
import { DEMO_QUESTIONS } from "@/data/demo/questions";

describe("database seed", () => {
  it("matches the committed supabase/seed.sql (run `npm run db:seed:generate` after editing demo data)", async () => {
    await expect(buildSeedSql()).toMatchFileSnapshot("../supabase/seed.sql");
  });

  it("escapes quotes and marks exactly one correct option per question", () => {
    const sql = buildSeedSql();
    expect(sql).toContain("l''");
    const options = sql.slice(sql.indexOf("insert into public.question_options"));
    const correct = options.match(/, true\)(,|;)$/gm) ?? [];
    expect((options.match(/^  \(/gm) ?? []).length).toBe(DEMO_QUESTIONS.length * 4);
    expect(correct.length).toBe(DEMO_QUESTIONS.length);
  });
});
