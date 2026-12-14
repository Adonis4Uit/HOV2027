import { NextResponse } from "next/server";
import { searchCities } from "@/lib/cities";

export function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 80) ?? "";
  return NextResponse.json(
    { cities: searchCities(q) },
    { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } },
  );
}
