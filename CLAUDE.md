# CLAUDE.md — permanent rules for Quiz Me

@AGENTS.md

Quiz Me is a competitive, community quiz platform (spec: `docs/PRODUCT_SPEC.md`).
Read `docs/ROADMAP.md` first to know which phase is in progress.

## Product rules (never break)
- **Server-authoritative.** Scores, timers, correct answers, wins, XP, MMR, QP,
  rewards, purchases and permissions are decided on the server. The browser
  never receives a correct answer before the question is closed, and never
  sends a score or a response time that the server trusts.
- **No fake features.** A button that does nothing must not look available.
  Unshipped sections show their roadmap phase (`ComingSoon`, disabled buttons).
- **Demo data is labelled.** Fictional players/leaderboards carry a visible
  "fictif / démo" badge and `isFictional: true`. Never present them as real.
- **No bots disguised as players.** Any bot opponent must be clearly labelled.
- **Original visuals only.** No franchise logos, artwork or screenshots
  (Jujutsu Kaisen, Pokémon, etc.). Theme covers are generated (`ThemeCover`).
- **Questions are factual, unambiguous, written in our own words,** with exactly
  one correct answer and a `source`.
- **No pay-to-win, no real-money payments** in the first version.

## Engineering rules
- Next.js 16 App Router with **Cache Components** enabled. Read
  `node_modules/next/dist/docs/` before using an API you are unsure of.
  Runtime data (cookies, searchParams, `useSearchParams`) must sit under `<Suspense>`.
- All gameplay/progression numbers live in config (`src/lib/game/config.ts`,
  `src/lib/progression/config.ts`), never in components.
- Pages read content only through `src/lib/data` (the repository). Never import
  `src/data/demo/*` from UI code.
- Game logic stays pure in `src/lib/game/engine.ts` (time and RNG injected) and is
  unit-tested. Route handlers are thin.
- Design tokens only (`bg-surface`, `text-muted`, `border-border`, `text-primary`…);
  no raw hex colours in components except generated theme covers.
- Icons: `lucide-react` only. No emoji as icons.
- UI copy is French for now; keep strings short, no marketing fluff.
- Don't add dependencies without a reason; don't remove features without a reason.
- Never commit secrets. Server-only modules import `server-only`.

## Before finishing any change
1. `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`
2. Check desktop and mobile (390 px) layouts.
3. Update `docs/CHANGELOG.md`, and `docs/ROADMAP.md` if a feature changed status.
4. Report clearly what is done and what is not.
