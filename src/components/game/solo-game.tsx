"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Coins, Flame, Gift, Heart, Keyboard, RotateCcw, Target, TrendingUp, Trophy, Volume2, VolumeX, WifiOff, X, Zap } from "lucide-react";
import { ThemeCover } from "@/components/quiz/theme-cover";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ApiError, gameApi, type AnswerResult, type GameSummary, type PlayMode, type StartResponse } from "@/lib/game/client";
import { playerActions, recentlySeenQuestions, useLocalPlayer } from "@/lib/player/local-store";
import { sfx, useSoundEnabled } from "@/lib/sound";
import type { PublicQuestion, ThemeVisual } from "@/lib/types";
import { cn, DIFFICULTY_LABEL, formatNumber } from "@/lib/utils";

interface ThemeInfo {
  id: string;
  slug: string;
  name: string;
  visual: ThemeVisual;
  questionCount: number;
}

type Phase =
  | { kind: "intro" }
  | { kind: "starting" }
  | { kind: "countdown"; value: number }
  | { kind: "question"; q: PublicQuestion; startedAt: number; pending: string | null }
  | { kind: "reveal"; q: PublicQuestion; result: AnswerResult }
  | { kind: "results"; summary: GameSummary }
  | { kind: "error"; message: string; retry: RetryAction };

/** What to re-run after a network/server error (all server calls are idempotent or guarded). */
type RetryAction =
  | { type: "start" }
  | { type: "next"; g: StartResponse }
  | { type: "finish"; g: StartResponse }
  | { type: "submit"; g: StartResponse; q: PublicQuestion; optionId: string | null };

const REVEAL_MS = 1800;

export interface GameConfigInfo {
  questionCount: number;
  timeLimitSeconds: number;
  readingDelayMs: number;
  /** Survival only. */
  lives?: number;
}

const MODE_LABEL: Record<PlayMode, string> = { solo: "Solo", survival: "Survie" };

/** Solo game and survival run: same screens, the server decides when the game ends. */
export function SoloGame({ theme, config, mode = "solo" }: { theme: ThemeInfo; config: GameConfigInfo; mode?: PlayMode }) {
  const player = useLocalPlayer();
  const [phase, setPhase] = useState<Phase>({ kind: "intro" });
  const [game, setGame] = useState<StartResponse | null>(null);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<AnswerResult[]>([]);
  const busy = useRef(false);
  // One advance per revealed question (see `advance`).
  const advancedFrom = useRef<number | null>(null);

  const fail = useCallback((err: unknown, retry: RetryAction) => {
    const message =
      err instanceof ApiError && err.code === "network"
        ? "Connexion perdue. Vérifie ta connexion puis réessaie."
        : err instanceof ApiError && err.status === 404
          ? "Cette partie a expiré. Lance une nouvelle partie."
          : err instanceof ApiError && err.code === "banned"
            ? "Ce compte est suspendu : tu ne peux pas lancer de partie."
            : err instanceof ApiError && err.code === "rate_limited"
              ? "Trop de requêtes d'un coup. Attends une minute puis réessaie."
              : "Une erreur est survenue côté serveur.";
    setPhase({ kind: "error", message, retry });
  }, []);

  const finish = useCallback(
    async (g: StartResponse) => {
      try {
        const summary = await gameApi.summary(g.gameId);
        playerActions.recordGame({
          gameId: summary.gameId,
          themeId: summary.themeId,
          themeSlug: theme.slug,
          mode,
          score: summary.totalScore,
          correct: summary.correctCount,
          total: summary.questionCount,
          xp: summary.xpEarned,
          averageResponseTime: summary.averageResponseTime,
          playedAt: new Date().toISOString(),
          questionIds: summary.questions.map((q) => q.questionId),
        });
        sfx.finish(summary.correctCount / Math.max(1, summary.questionCount));
        setPhase({ kind: "results", summary });
      } catch (err) {
        fail(err, { type: "finish", g });
      }
    },
    [fail, mode, theme.slug],
  );

  const nextQuestion = useCallback(
    async (g: StartResponse) => {
      try {
        const { question, finished } = await gameApi.next(g.gameId);
        if (!question || finished) return finish(g);
        // The timer starts once the reading delay is over and the answers appear.
        setPhase({ kind: "question", q: question, startedAt: performance.now() + question.readingDelayMs, pending: null });
      } catch (err) {
        fail(err, { type: "next", g });
      }
    },
    [fail, finish],
  );

  const start = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    sfx.unlock();
    setPhase({ kind: "starting" });
    setScore(0);
    setResults([]);
    advancedFrom.current = null;
    try {
      const g = await gameApi.start(mode, theme.slug, recentlySeenQuestions(player, theme.id, mode === "survival" ? 6 : 2));
      setGame(g);
      for (let i = g.countdownSeconds; i > 0; i--) {
        setPhase({ kind: "countdown", value: i });
        sfx.countdown();
        await new Promise((r) => setTimeout(r, 1000));
      }
      sfx.go();
      await nextQuestion(g);
    } catch (err) {
      fail(err, { type: "start" });
    } finally {
      busy.current = false;
    }
  }, [fail, mode, nextQuestion, player, theme.id, theme.slug]);

  const submit = useCallback(
    async (g: StartResponse, q: PublicQuestion, optionId: string | null) => {
      busy.current = true;
      try {
        const result = await gameApi.answer(g.gameId, q.index, optionId);
        if (result.correct) sfx.correct();
        else if (result.timedOut) sfx.timeout();
        else sfx.wrong();
        setScore(result.totalScore);
        setResults((r) => [...r.filter((x) => x.index !== result.index), result]);
        setPhase({ kind: "reveal", q, result });
      } catch (err) {
        // Retrying is safe: the server records only the first answer.
        fail(err, { type: "submit", g, q, optionId });
      } finally {
        busy.current = false;
      }
    },
    [fail],
  );

  const answer = useCallback(
    (optionId: string | null) => {
      if (phase.kind !== "question" || phase.pending !== null || !game || busy.current) return;
      if (optionId !== null && performance.now() < phase.startedAt) return; // still reading
      setPhase({ ...phase, pending: optionId ?? "__timeout" });
      submit(game, phase.q, optionId);
    },
    [game, phase, submit],
  );

  const retry = useCallback(
    (a: RetryAction) => {
      if (a.type === "start") start();
      else if (a.type === "next") nextQuestion(a.g);
      else if (a.type === "finish") finish(a.g);
      else submit(a.g, a.q, a.optionId);
    },
    [finish, nextQuestion, start, submit],
  );

  // One advance per revealed question: the "Suivant" button, Enter and the auto-advance
  // timer can all fire while the next request is in flight. A second /next would be
  // refused by the server (question already served) and end the game in an error.
  const advance = useCallback(() => {
    if (phase.kind !== "reveal" || !game) return;
    if (advancedFrom.current === phase.q.index) return;
    advancedFrom.current = phase.q.index;
    if (phase.result.isLast) finish(game);
    else nextQuestion(game);
  }, [finish, game, nextQuestion, phase]);

  // Auto-advance after the reveal.
  useEffect(() => {
    if (phase.kind !== "reveal") return;
    const t = setTimeout(advance, REVEAL_MS);
    return () => clearTimeout(t);
  }, [phase, advance]);

  // Client-side timeout: report "no answer"; the server re-checks the time anyway.
  useEffect(() => {
    if (phase.kind !== "question" || phase.pending !== null || !game) return;
    const remaining = game.timeLimitSeconds * 1000 - (performance.now() - phase.startedAt);
    const t = setTimeout(() => answer(null), Math.max(0, remaining));
    return () => clearTimeout(t);
  }, [phase, game, answer]);

  const [soundOn, toggleSound] = useSoundEnabled();

  // Keyboard: 1-4 to answer, Enter to start / continue, M to mute.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "m" || e.key === "M") return toggleSound();
      if (phase.kind === "question" && /^[1-4]$/.test(e.key)) {
        const opt = phase.q.options[Number(e.key) - 1];
        if (opt) answer(opt.id);
      } else if (e.key === "Enter") {
        if (phase.kind === "intro") start();
        else if (phase.kind === "reveal") advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, answer, start, advance, toggleSound]);

  const survival = mode === "survival";
  const total = survival ? null : (game?.questionCount ?? config.questionCount);
  const maxLives = game?.lives ?? config.lives ?? 0;
  const lives =
    phase.kind === "reveal" ? (phase.result.lives ?? maxLives) : phase.kind === "question" ? (phase.q.lives ?? maxLives) : maxLives;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 pb-8 pt-4 md:pt-6">
      <TopBar theme={theme} mode={mode} phase={phase} score={score} soundOn={soundOn} onToggleSound={toggleSound} />

      {(phase.kind === "question" || phase.kind === "reveal") &&
        (total === null ? (
          <Lives lives={lives} max={maxLives} />
        ) : (
          <Segments total={total} current={phase.q.index} results={results} />
        ))}

      <div className="flex flex-1 flex-col justify-center py-6">
        {phase.kind === "intro" && <Intro theme={theme} mode={mode} config={config} onStart={start} />}
        {phase.kind === "starting" && <Center><p className="text-sm text-muted">Préparation de la partie…</p></Center>}
        {phase.kind === "countdown" && (
          <Center>
            <p key={phase.value} className="animate-pop text-7xl font-semibold tabular-nums text-fg" aria-live="assertive">
              {phase.value}
            </p>
            <p className="mt-3 text-sm text-muted">Prépare-toi</p>
          </Center>
        )}
        {(phase.kind === "question" || phase.kind === "reveal") && game && (
          <QuestionView
            key={phase.q.index}
            q={phase.q}
            total={total}
            timeLimit={game.timeLimitSeconds}
            readingDelayMs={phase.q.readingDelayMs}
            pending={phase.kind === "question" ? phase.pending : null}
            result={phase.kind === "reveal" ? phase.result : null}
            onAnswer={(id) => answer(id)}
            onNext={advance}
          />
        )}
        {phase.kind === "results" && <Results theme={theme} summary={phase.summary} onReplay={start} />}
        {phase.kind === "error" && (
          <Center>
            <WifiOff className="size-6 text-muted" />
            <p className="mt-3 text-sm text-fg">{phase.message}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" asChild><Link href={`/quiz/${theme.slug}`}>Retour au thème</Link></Button>
              <Button onClick={() => retry(phase.retry)}><RotateCcw /> Réessayer</Button>
            </div>
          </Center>
        )}
      </div>
    </div>
  );
}

/* --------------------------------- parts --------------------------------- */

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col items-center justify-center text-center animate-fade-in">{children}</div>;
}

function TopBar({
  theme, mode, phase, score, soundOn, onToggleSound,
}: { theme: ThemeInfo; mode: PlayMode; phase: Phase; score: number; soundOn: boolean; onToggleSound: () => void }) {
  const playing = phase.kind === "question" || phase.kind === "reveal" || phase.kind === "countdown";
  return (
    <div className="flex items-center gap-3">
      <Link
        href={`/quiz/${theme.slug}`}
        className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-fg"
        aria-label={playing ? "Quitter la partie" : "Retour au thème"}
      >
        <X className="size-5" />
      </Link>
      <ThemeCover visual={theme.visual} name={theme.name} size="tile" className="size-8 rounded-md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{theme.name}</p>
        <p className="text-xs text-muted">{MODE_LABEL[mode]}</p>
      </div>
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={!soundOn}
        aria-label={soundOn ? "Couper le son (M)" : "Activer le son (M)"}
        title={soundOn ? "Couper le son (M)" : "Activer le son (M)"}
        className="flex size-9 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-surface-hover hover:text-fg"
      >
        {soundOn ? <Volume2 className="size-[18px]" /> : <VolumeX className="size-[18px]" />}
      </button>
      {(phase.kind === "question" || phase.kind === "reveal") && (
        <div className="min-w-16 text-right" aria-live="polite">
          <p className="text-[11px] uppercase tracking-wide text-subtle">Score</p>
          <p className="text-lg font-semibold tabular-nums leading-tight">{formatNumber(score)}</p>
        </div>
      )}
    </div>
  );
}

function Segments({ total, current, results }: { total: number; current: number; results: AnswerResult[] }) {
  return (
    <div className="mt-4 flex gap-1" aria-label={`Question ${current + 1} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const r = results.find((x) => x.index === i);
        return (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              r ? (r.correct ? "bg-success" : "bg-error") : i === current ? "bg-fg/60" : "bg-surface-hover",
            )}
          />
        );
      })}
    </div>
  );
}

/** Survival: one heart per life. */
function Lives({ lives, max }: { lives: number; max: number }) {
  return (
    <div className="mt-4 flex items-center gap-1.5" role="img" aria-label={`${lives} vie${lives > 1 ? "s" : ""} sur ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <Heart
          key={i}
          className={cn("size-4 transition-colors", i < lives ? "fill-error text-error" : "text-subtle")}
          aria-hidden
        />
      ))}
    </div>
  );
}

function Intro({ theme, mode, config, onStart }: { theme: ThemeInfo; mode: PlayMode; config: GameConfigInfo; onStart: () => void }) {
  const survival = mode === "survival";
  return (
    <div className="mx-auto w-full max-w-md animate-fade-in">
      <ThemeCover visual={theme.visual} name={theme.name} className="aspect-[16/9] w-full rounded-xl border border-border" />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">{theme.name}</h1>
      <p className="mt-1 text-sm text-muted">{survival ? "Mode survie" : "Partie solo classique"}</p>
      <ul className="mt-5 space-y-2.5 text-sm">
        {survival ? (
          <>
            <li className="flex items-center gap-3"><Heart className="size-4 text-primary" /> {config.lives} vies : une erreur ou un temps écoulé en coûte une</li>
            <li className="flex items-center gap-3"><TrendingUp className="size-4 text-primary" /> Des questions de plus en plus difficiles, jamais deux fois la même</li>
          </>
        ) : (
          <li className="flex items-center gap-3"><Target className="size-4 text-primary" /> {config.questionCount} questions, de facile à expert</li>
        )}
        <li className="flex items-center gap-3">
          <Clock className="size-4 text-primary" />
          {(config.readingDelayMs / 1000).toLocaleString("fr-FR")} s pour lire, puis {config.timeLimitSeconds} s pour répondre, une seule réponse
        </li>
        <li className="flex items-center gap-3"><Zap className="size-4 text-primary" /> 500 à 1 000 points par bonne réponse selon ta rapidité</li>
        <li className="hidden items-center gap-3 sm:flex">
          <Keyboard className="size-4 text-primary" /> Réponds avec <Kbd>1</Kbd><Kbd>2</Kbd><Kbd>3</Kbd><Kbd>4</Kbd>, son avec <Kbd>M</Kbd>
        </li>
      </ul>
      <Button size="lg" className="mt-6 w-full" onClick={onStart} autoFocus>
        Commencer <Kbd className="ml-1 border-white/20 bg-white/10 text-white/80">Entrée</Kbd>
      </Button>
      <p className="mt-3 text-center text-xs text-subtle">
        Le score est calculé par le serveur. Questions de démonstration rédigées par l&apos;équipe Quiz Me.
      </p>
    </div>
  );
}

function QuestionView({
  q, total, timeLimit, readingDelayMs, pending, result, onAnswer, onNext,
}: {
  q: PublicQuestion;
  total: number | null;
  timeLimit: number;
  readingDelayMs: number;
  pending: string | null;
  result: AnswerResult | null;
  onAnswer: (id: string) => void;
  onNext: () => void;
}) {
  const [open, setOpen] = useState(readingDelayMs <= 0);
  useEffect(() => {
    if (open) return;
    const t = setTimeout(() => {
      setOpen(true);
      sfx.reveal();
    }, readingDelayMs);
    return () => clearTimeout(t);
  }, [open, readingDelayMs]);

  const locked = pending !== null || result !== null;
  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Question <span className="font-semibold text-fg">{q.index + 1}</span>{total !== null && <> / {total}</>}
        </span>
        <Badge variant={q.difficulty === "expert" ? "legendary" : "neutral"}>{DIFFICULTY_LABEL[q.difficulty]}</Badge>
      </div>

      <Timer timeLimit={timeLimit} running={open && !locked} reading={!open} readingDelayMs={readingDelayMs} />

      <h2 className="mt-6 min-h-[3.5rem] text-xl font-semibold leading-snug tracking-tight md:text-2xl">{q.prompt}</h2>

      <div
        className={cn("mt-6 grid gap-2.5 transition-opacity duration-200 md:grid-cols-2", open ? "opacity-100" : "pointer-events-none opacity-0")}
        role="group"
        aria-label="Réponses"
        aria-hidden={!open}
      >
        {q.options.map((o, i) => {
          const isChosen = (result ? result.chosenOptionId : pending) === o.id;
          const isCorrect = result?.correctOptionId === o.id;
          const state = result ? (isCorrect ? "correct" : isChosen ? "wrong" : "dim") : isChosen ? "pending" : "idle";
          return (
            <button
              key={o.id}
              type="button"
              disabled={locked || !open}
              onClick={() => onAnswer(o.id)}
              aria-keyshortcuts={String(i + 1)}
              className={cn(
                "group flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 text-left text-[15px] transition-[background-color,border-color,opacity] duration-150 disabled:cursor-default",
                state === "idle" && "border-border bg-surface hover:border-primary/60 hover:bg-surface-hover",
                state === "pending" && "border-primary bg-primary-soft",
                state === "correct" && "animate-pop border-success bg-success-soft",
                state === "wrong" && "animate-shake border-error bg-error-soft",
                state === "dim" && "border-border bg-surface opacity-45",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs",
                  state === "correct" ? "border-success bg-success text-white" : state === "wrong" ? "border-error bg-error text-white" : "border-border text-muted",
                )}
              >
                {state === "correct" ? <Check className="size-3.5" /> : state === "wrong" ? <X className="size-3.5" /> : i + 1}
              </span>
              <span className="text-fg">{o.text}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 min-h-16" aria-live="polite">
        {result && (
          <div className="flex flex-col gap-3 animate-fade-in sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className={cn("text-sm font-semibold", result.correct ? "text-success" : "text-error")}>
                {result.correct
                  ? `Bonne réponse · +${formatNumber(result.points)} pts en ${result.responseTime.toFixed(1).replace(".", ",")} s`
                  : result.timedOut
                    ? "Temps écoulé · 0 pt"
                    : "Mauvaise réponse · 0 pt"}
              </p>
              {result.explanation && <p className="mt-0.5 text-[13px] text-muted">{result.explanation}</p>}
            </div>
            <Button variant="secondary" size="sm" onClick={onNext} className="self-start sm:self-auto">
              {result.isLast ? "Voir les résultats" : "Suivante"} <ArrowRight />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Timer({
  timeLimit, running, reading, readingDelayMs,
}: { timeLimit: number; running: boolean; reading: boolean; readingDelayMs: number }) {
  const [left, setLeft] = useState(timeLimit);
  const start = useRef(0);
  const lastTick = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    if (!start.current) start.current = performance.now();
    const id = setInterval(() => {
      const l = Math.max(0, timeLimit - (performance.now() - start.current) / 1000);
      setLeft(l);
      const sec = Math.ceil(l);
      if (sec !== lastTick.current && sec < timeLimit) {
        lastTick.current = sec;
        sfx.tick(sec);
      }
    }, 50);
    return () => clearInterval(id);
  }, [running, timeLimit]);

  const urgent = left <= 3;
  return (
    <div className="mt-3 flex items-center gap-3">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
        {reading ? (
          // Reading phase: a thin bar fills up until the answers appear.
          <div
            className="h-full origin-left rounded-full bg-fg/25"
            style={{ animation: `qm-fill ${readingDelayMs}ms linear forwards` }}
          />
        ) : (
          <div
            className={cn("h-full origin-left rounded-full", urgent ? "bg-error" : "bg-primary")}
            style={{ animation: `qm-timer ${timeLimit}s linear forwards`, animationPlayState: running ? "running" : "paused" }}
          />
        )}
      </div>
      <span
        className={cn("w-14 text-right font-mono text-sm tabular-nums", reading ? "text-subtle" : urgent ? "animate-pulse text-error" : "text-muted")}
        aria-label={reading ? "Lecture de la question" : `${Math.ceil(left)} secondes restantes`}
      >
        {reading ? "Lis…" : `${Math.ceil(left)}s`}
      </span>
    </div>
  );
}

function Results({ theme, summary, onReplay }: { theme: ThemeInfo; summary: GameSummary; onReplay: () => void }) {
  if (summary.mode === "survival") return <SurvivalResults theme={theme} summary={summary} onReplay={onReplay} />;
  const ratio = summary.correctCount / summary.questionCount;
  const verdict = summary.perfect ? "Partie parfaite" : ratio >= 0.75 ? "Excellent" : ratio >= 0.5 ? "Bien joué" : "Continue à t'entraîner";
  return (
    <div className="animate-fade-in">
      <div className="text-center">
        <div className={cn("mx-auto flex size-12 items-center justify-center rounded-full", summary.perfect ? "bg-legendary-soft text-legendary" : "bg-primary-soft text-primary")}>
          <Trophy className="size-6" />
        </div>
        <p className="mt-3 text-sm text-muted">{verdict}</p>
        <p className="mt-1 text-5xl font-semibold tabular-nums tracking-tight">{formatNumber(summary.totalScore)}</p>
        <p className="mt-1 text-xs text-subtle">sur {formatNumber(summary.maxScore)} points possibles</p>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border text-center">
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">Bonnes réponses</dt>
          <dd className="text-lg font-semibold tabular-nums">{summary.correctCount}/{summary.questionCount}</dd>
        </div>
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">Temps moyen</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {summary.averageResponseTime === null ? "—" : `${summary.averageResponseTime.toFixed(1).replace(".", ",")} s`}
          </dd>
        </div>
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">XP gagnée</dt>
          <dd className="text-lg font-semibold tabular-nums text-primary">+{summary.xpEarned}</dd>
        </div>
      </dl>

      {summary.progress && summary.progress.length > 0 && <ProgressRecap events={summary.progress} />}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={onReplay}><RotateCcw /> Rejouer</Button>
        <Button size="lg" variant="secondary" className="flex-1" asChild>
          <Link href={`/quiz/${theme.slug}`}>Retour au thème</Link>
        </Button>
      </div>

      <p className="mt-4 text-center text-xs text-subtle">
        {summary.saved ? "Partie enregistrée sur ton compte." : "Partie enregistrée sur cet appareil."}
      </p>
    </div>
  );
}

function SurvivalResults({ theme, summary, onReplay }: { theme: ThemeInfo; summary: GameSummary; onReplay: () => void }) {
  const exhausted = summary.survival?.exhausted ?? false;
  return (
    <div className="animate-fade-in">
      <div className="text-center">
        <div className={cn("mx-auto flex size-12 items-center justify-center rounded-full", exhausted ? "bg-legendary-soft text-legendary" : "bg-primary-soft text-primary")}>
          {exhausted ? <Trophy className="size-6" /> : <Heart className="size-6" />}
        </div>
        <p className="mt-3 text-sm text-muted">{exhausted ? "Tu as répondu à toutes les questions du thème" : "Plus de vies"}</p>
        <p className="mt-1 text-5xl font-semibold tabular-nums tracking-tight">{summary.correctCount}</p>
        <p className="mt-1 text-xs text-subtle">
          bonne{summary.correctCount > 1 ? "s" : ""} réponse{summary.correctCount > 1 ? "s" : ""} sur {summary.questionCount} question{summary.questionCount > 1 ? "s" : ""}
        </p>
      </div>

      <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border text-center">
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">Score</dt>
          <dd className="text-lg font-semibold tabular-nums">{formatNumber(summary.totalScore)}</dd>
        </div>
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">Temps moyen</dt>
          <dd className="text-lg font-semibold tabular-nums">
            {summary.averageResponseTime === null ? "—" : `${summary.averageResponseTime.toFixed(1).replace(".", ",")} s`}
          </dd>
        </div>
        <div className="bg-surface px-3 py-3">
          <dt className="text-xs text-muted">XP gagnée</dt>
          <dd className="text-lg font-semibold tabular-nums text-primary">+{summary.xpEarned}</dd>
        </div>
      </dl>

      {summary.progress && summary.progress.length > 0 && <ProgressRecap events={summary.progress} />}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <Button size="lg" className="flex-1" onClick={onReplay}><RotateCcw /> Rejouer</Button>
        <Button size="lg" variant="secondary" className="flex-1" asChild>
          <Link href={`/quiz/${theme.slug}`}>Retour au thème</Link>
        </Button>
      </div>

      <p className="mt-4 text-center text-xs text-subtle">
        {summary.saved ? "Partie enregistrée sur ton compte." : "Partie enregistrée sur cet appareil."}
      </p>
    </div>
  );
}

/** Missions and QP earned by the game that just ended (computed by the server). */
function ProgressRecap({ events }: { events: NonNullable<GameSummary["progress"]> }) {
  const credited = events.filter((e) => e.kind !== "reward");
  const toClaim = events.filter((e) => e.kind === "reward");
  return (
    <div className="mt-4 rounded-lg border border-border bg-surface p-3 text-sm">
      <ul className="space-y-1.5">
        {credited.map((e) => (
          <li key={e.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-muted">
              {e.kind === "streak" ? <Flame className="size-3.5 text-legendary" /> : <Coins className="size-3.5 text-legendary" />} {e.label}
            </span>
            <span className="font-medium tabular-nums text-legendary">+{e.qp} QP</span>
          </li>
        ))}
        {toClaim.map((e) => (
          <li key={e.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Gift className="size-3.5 text-primary" /> {e.label}
            </span>
            <span className="text-xs text-muted tabular-nums">+{formatNumber(e.qp)} QP à récupérer</span>
          </li>
        ))}
      </ul>
      {toClaim.length > 0 && (
        <Button asChild size="sm" variant="secondary" className="mt-3 w-full">
          <Link href="/missions"><Gift /> Récupérer mes récompenses</Link>
        </Button>
      )}
    </div>
  );
}
