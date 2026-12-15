import { NextResponse } from "next/server";
import { cityById, searchCities } from "@/lib/cities";

export function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const id = Number(sp.get("id"));
  if (id) {
    const c = cityById(id);
    return NextResponse.json({ cities: c ? [c] : [] }, { headers: { "Cache-Control": "public, max-age=86400" } });
  }
  const q = sp.get("q")?.slice(0, 80) ?? "";
  return NextResponse.json(
    { cities: searchCities(q) },
    { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } },
  );
}
