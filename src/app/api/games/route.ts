import { NextResponse } from "next/server";
import { isBanned } from "@/lib/admin/restrictions.server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore, readJson } from "@/lib/game/http";
import { RATE_LIMITS } from "@/lib/security/config";
import { rateKey, rateLimit, tooManyRequests } from "@/lib/security/rate-limit.server";

/** POST /api/games — start a solo game or a survival run. Signed-in players own their game. */
export async function POST(req: Request) {
  const body = await readJson(req);
  const themeSlug = typeof body.themeSlug === "string" ? body.themeSlug : "";
  const recentlySeen = Array.isArray(body.recentlySeen)
    ? body.recentlySeen.filter((x): x is string => typeof x === "string").slice(0, 500)
    : [];
  if (body.mode !== "solo" && body.mode !== "survival") {
    return NextResponse.json({ error: "unsupported_mode" }, { status: 400 });
  }
  try {
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    const limit = await rateLimit(RATE_LIMITS.gameStart, await rateKey(userId));
    if (!limit.ok) return tooManyRequests(limit);
    if (userId && (await isBanned(userId))) {
      return NextResponse.json({ error: "banned", message: "Ce compte est suspendu." }, { status: 403 });
    }
    const start = body.mode === "survival" ? service.startSurvival : service.startSolo;
    return NextResponse.json(await start(themeSlug, userId, recentlySeen), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
