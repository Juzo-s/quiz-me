import { NextResponse } from "next/server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore, readJson } from "@/lib/game/http";
import { RATE_LIMITS } from "@/lib/security/config";
import { rateKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit.server";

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
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    const limit = await rateLimit(RATE_LIMITS.gameAction, await rateKey(userId));
    if (!limit.ok) return tooManyRequests(limit);
    return NextResponse.json(await service.answer(id, index, optionId, userId), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
