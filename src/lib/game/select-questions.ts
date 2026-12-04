import { DIFFICULTIES, type Difficulty, type Question } from "@/lib/types";
import { shuffle, type Rng } from "./random";

export interface SelectionOptions {
  count: number;
  distribution: Record<Difficulty, number>;
  /** Question ids the player saw recently; reused only if nothing else is left. */
  recentlySeen?: ReadonlySet<string>;
  rng?: Rng;
}

/**
 * Picks `count` distinct published questions following the difficulty
 * distribution as closely as the bank allows, ordered easy → expert.
 *
 * For every slot of the distribution we look, in order, at:
 *  1. fresh questions of the wanted difficulty,
 *  2. fresh questions of the nearest difficulties,
 *  3. recently seen questions (same order).
 */
export function selectQuestions(bank: readonly Question[], opts: SelectionOptions): Question[] {
  const rng = opts.rng ?? Math.random;
  const seen = opts.recentlySeen ?? new Set<string>();
  const published = bank.filter((q) => q.status === "published");

  const pools = (stale: boolean) =>
    new Map<Difficulty, Question[]>(
      DIFFICULTIES.map((d) => [
        d,
        shuffle(
          published.filter((q) => q.difficulty === d && seen.has(q.id) === stale),
          rng,
        ),
      ]),
    );
  const fresh = pools(false);
  const stale = pools(true);

  const slots: Difficulty[] = DIFFICULTIES.flatMap((d) =>
    Array.from({ length: opts.distribution[d] }, () => d),
  );
  // If the distribution is shorter than `count`, extra slots favour medium.
  while (slots.length < opts.count) slots.push("medium");

  const picked: Question[] = [];
  for (const slot of slots.slice(0, opts.count)) {
    const order = [slot, ...neighbours(slot)];
    const q =
      order.map((d) => fresh.get(d)!).find((p) => p.length > 0)?.shift() ??
      order.map((d) => stale.get(d)!).find((p) => p.length > 0)?.shift();
    if (!q) break; // bank exhausted
    picked.push(q);
  }

  const rank = (d: Difficulty) => DIFFICULTIES.indexOf(d);
  return picked.sort((a, b) => rank(a.difficulty) - rank(b.difficulty));
}

function neighbours(d: Difficulty): Difficulty[] {
  const i = DIFFICULTIES.indexOf(d);
  return DIFFICULTIES.map((x, j) => ({ x, dist: Math.abs(i - j), j }))
    .filter((e) => e.dist > 0)
    .sort((a, b) => a.dist - b.dist || a.j - b.j)
    .map((e) => e.x);
}
