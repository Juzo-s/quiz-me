import { NextResponse } from "next/server";
import { gameService } from "@/lib/game/service";
import { errorResponse, noStore, readJson } from "@/lib/game/http";

/**
 * POST /api/games/:id/answer — lock an answer. Body: { index, optionId | null }.
 * The client never sends a score or a time: both are computed here.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/games/[id]/answer">) {
  const { id } = await ctx.params;
  const body = await readJson(req);
  const index = typeof body.index === "number" && Number.isInteger(body.index) ? body.index : -1;
  const optionId = typeof body.optionId === "string" ? body.optionId : null;
  try {
    return NextResponse.json(gameService.answer(id, index, optionId), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
