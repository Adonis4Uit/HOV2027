import { NextResponse } from "next/server";
import { brainFix } from "@/lib/brain/fix";
import { pointTexts } from "@/lib/brain/matrix-points";
import type { Lang } from "@/lib/tarot";

/** GET ?lang= → what the 22 arcana say on the points of the Matrix, for life and for clothes (N92). The same for everyone: no date and no name come here. */
export async function GET(req: Request) {
  const l = new URL(req.url).searchParams.get("lang"), lang: Lang = l === "en" || l === "it" ? l : "pl";
  await brainFix();
  return NextResponse.json(await pointTexts(lang), { headers: { "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600" } });
}
