import { NextResponse } from "next/server";
import { gameService } from "@/lib/game/service";
import { errorResponse, noStore } from "@/lib/game/http";

/** POST /api/games/:id/next — serve the next question and start its server timer. */
export async function POST(_req: Request, ctx: RouteContext<"/api/games/[id]/next">) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(gameService.next(id), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
