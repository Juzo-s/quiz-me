"use client";

import type { PublicQuestion } from "@/lib/types";
import type { ProgressEvent } from "@/lib/progression/missions";
import type { AnswerResult, GameSummary as EngineSummary } from "./engine";

/** Typed client for the game API. Holds no game logic: the server decides. */

export type PlayMode = "solo" | "survival";

export interface StartResponse {
  gameId: string;
  themeId: string;
  mode: PlayMode;
  /** Solo: questions in the game. Survival: questions available for the run. */
  questionCount: number;
  /** Survival only. */
  lives?: number;
  timeLimitSeconds: number;
  countdownSeconds: number;
}

export class ApiError extends Error {
  constructor(public status: number, public code: string) {
    super(code);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { "Content-Type": "application/json" }, cache: "no-store" });
  } catch {
    throw new ApiError(0, "network");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? "unknown");
  return body as T;
}

export const gameApi = {
  start: (mode: PlayMode, themeSlug: string, recentlySeen: string[]) =>
    call<StartResponse>("/api/games", { method: "POST", body: JSON.stringify({ mode, themeSlug, recentlySeen }) }),
  next: (gameId: string) =>
    call<{ question: PublicQuestion | null; finished: boolean }>(`/api/games/${gameId}/next`, { method: "POST" }),
  answer: (gameId: string, index: number, optionId: string | null) =>
    call<AnswerResult>(`/api/games/${gameId}/answer`, { method: "POST", body: JSON.stringify({ index, optionId }) }),
  summary: (gameId: string) => call<GameSummary>(`/api/games/${gameId}/summary`),
};

export type { AnswerResult };
export type GameSummary = EngineSummary & { saved: boolean; progress: ProgressEvent[] | null };
