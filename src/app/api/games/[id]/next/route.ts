import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore } from "@/lib/game/http";
import { RATE_LIMITS } from "@/lib/security/config";
import { rateKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit.server";

/** POST /api/games/:id/next — serve the next question and start its server timer. */
export async function POST(_req: Request, ctx: RouteContext<"/api/games/[id]/next">) {
  const { id } = await ctx.params;
  try {
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    const limit = await rateLimit(RATE_LIMITS.gameAction, await rateKey(userId));
    if (!limit.ok) return tooManyRequests(limit);
    return NextResponse.json(await service.next(id, userId), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
