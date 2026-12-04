import { NextResponse } from "next/server";
import { gameService } from "@/lib/game/service";
import { errorResponse, noStore, readJson } from "@/lib/game/http";

/** POST /api/games — start a solo game on a theme. */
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
    return NextResponse.json(gameService.startSolo(themeSlug, recentlySeen), noStore);
  } catch (err) {
    return errorResponse(err);
  }
}
