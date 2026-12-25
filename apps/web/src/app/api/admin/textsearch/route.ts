import { can } from "@/lib/admin-i18n";
import { getSession } from "@/lib/supabase/server";
import { textSearch, type Area, type Lg } from "@/lib/text-search";

export const dynamic = "force-dynamic";
const AREAS: Area[] = ["site", "panel", "content", "reports"], LANGS: Lg[] = ["pl", "en", "it"];

/** GET /api/admin/textsearch?q=&a=site,panel&l=it,pl&x=1 — for those who may edit the texts; each part follows the rights of its section. */
export async function GET(req: Request) {
  const { supabase, profile } = await getSession(), role = (profile?.role as string | undefined) ?? "customer";
  if (!can(role, "content")) return Response.json({ error: "forbidden" }, { status: 403 });
  const p = new URL(req.url).searchParams, q = (p.get("q") ?? "").trim().slice(0, 200);
  const areas = AREAS.filter((k) => (p.get("a") ?? AREAS.join(",")).split(",").includes(k)), langs = LANGS.filter((k) => (p.get("l") ?? LANGS.join(",")).split(",").includes(k));
  if (q.length < 2) return Response.json({ hits: [], total: { site: 0, panel: 0, content: 0, reports: 0 } });
  return Response.json(await textSearch(supabase, { q, areas, langs: langs.length ? langs : LANGS, exact: p.get("x") === "1", role, ui: LANGS.find((k) => k === p.get("ui")), limit: Math.min(300, Number(p.get("n")) || 60) }), { headers: { "Cache-Control": "no-store" } });
}
