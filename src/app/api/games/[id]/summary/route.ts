import { NextResponse } from "next/server";
import { gameService } from "@/lib/game/service";
import { errorResponse, noStore } from "@/lib/game/http";

/** GET /api/games/:id/summary — final results, only once the game is finished. */
export async function GET(_req: Request, ctx: RouteContext<"/api/games/[id]/summary">) {
  const { id } = await ctx.params;
  try {
    return NextResponse.json(gameService.summary(id), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
