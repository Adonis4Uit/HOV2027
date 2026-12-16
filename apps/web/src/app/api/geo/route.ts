import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Which country header the host sends (names only, plus the country itself): used to pick PLN or EUR. */
export function GET(req: NextRequest) {
  const names = [...req.headers.keys()].filter((k) => /country|geo|cf-|x-forwarded-for/i.test(k)).map((k) => (k === "x-forwarded-for" ? k : `${k}=${/country/i.test(k) ? req.headers.get(k) : "…"}`));
  return NextResponse.json({ cc: req.cookies.get("hov_cc")?.value ?? null, headers: names }, { headers: { "cache-control": "no-store" } });
}
