import "server-only";
import { NextResponse } from "next/server";
import { GameError } from "./engine";

const STATUS: Record<GameError["code"], number> = {
  not_found: 404,
  finished: 409,
  question_in_progress: 409,
  wrong_question: 409,
  not_started: 409,
  invalid_option: 400,
  too_early: 425,
  not_finished: 409,
};

export function errorResponse(err: unknown) {
  if (err instanceof GameError) {
    return NextResponse.json({ error: err.code, message: err.message }, { status: STATUS[err.code] });
  }
  console.error(err);
  return NextResponse.json({ error: "internal" }, { status: 500 });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export const noStore = { headers: { "Cache-Control": "no-store" } };
