import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore } from "@/lib/game/http";

/** GET /api/games/:id/summary — final results, only once the game is finished. */
export async function GET(_req: Request, ctx: RouteContext<"/api/games/[id]/summary">) {
  const { id } = await ctx.params;
  try {
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    return NextResponse.json(await service.summary(id, userId), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
