import { saveAstroProfile } from "@/lib/actions/account";

// The astral profile is saved through a plain route: a page opened before a deploy keeps working
// (an old page calling a server action of the previous deploy would fail and reload).
export async function POST(req: Request) {
  let body: { date?: string; time?: string; cityId?: number | null; cityName?: string } = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "date" }, { status: 400 });
  }
  const r = await saveAstroProfile({ date: String(body.date ?? ""), time: body.time || undefined, cityId: body.cityId ?? null, cityName: body.cityName });
  return Response.json(r, { status: r.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } });
}
