import { NextResponse } from "next/server";
import { isBanned } from "@/lib/admin/restrictions.server";
import { getUserId } from "@/lib/auth/session";
import { getGameService } from "@/lib/game/service";
import { errorResponse, noStore, readJson } from "@/lib/game/http";

/** POST /api/games — start a solo game on a theme. Signed-in players own their game. */
export async function POST(req: Request) {
  const body = await readJson(req);
  const themeSlug = typeof body.themeSlug === "string" ? body.themeSlug : "";
  const recentlySeen = Array.isArray(body.recentlySeen)
    ? body.recentlySeen.filter((x): x is string => typeof x === "string").slice(0, 500)
    : [];
  if (body.mode !== "solo") {
    return NextResponse.json({ error: "unsupported_mode" }, { status: 400 });
  }
  try {
    const [service, userId] = await Promise.all([getGameService(), getUserId()]);
    if (userId && (await isBanned(userId))) {
      return NextResponse.json({ error: "banned", message: "Ce compte est suspendu." }, { status: 403 });
    }
    return NextResponse.json(await service.startSolo(themeSlug, userId, recentlySeen), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
