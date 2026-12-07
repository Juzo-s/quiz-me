import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore } from "@/lib/game/http";
import { RATE_LIMITS } from "@/lib/security/config";
import { rateKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit.server";

/** GET /api/games/:id/summary — final results, only once the game is finished. */
export async function GET(_req: Request, ctx: RouteContext<"/api/games/[id]/summary">) {
  const { id } = await ctx.params;
  try {
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    const limit = await rateLimit(RATE_LIMITS.gameAction, await rateKey(userId));
    if (!limit.ok) return tooManyRequests(limit);
    return NextResponse.json(await service.summary(id, userId), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
