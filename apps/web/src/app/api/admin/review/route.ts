import { can } from "@/lib/admin-i18n";
import { type Lg, reviewList } from "@/lib/review-list";
import { getSession } from "@/lib/supabase/server";
import { roleOf } from "@/lib/team";

export const dynamic = "force-dynamic";
/** GET /api/admin/review?l=en&ui=it&ns=&n=40 — the translator's list (F13). */
export async function GET(req: Request) {
  const { supabase, user, profile } = await getSession(); if (!user || !can(roleOf(profile), "content")) return Response.json({ error: "forbidden" }, { status: 403 });
  const q = new URL(req.url).searchParams, lg = (x: string | null, d: Lg): Lg => (x === "pl" || x === "en" || x === "it" ? x : d), ns = q.get("ns") ?? "";
  return Response.json(await reviewList(supabase, lg(q.get("l"), "en"), lg(q.get("ui"), "pl"), /^[\w-]{0,60}$/.test(ns) ? ns : "", Math.min(200, Math.max(10, Number(q.get("n")) || 30))), { headers: { "Cache-Control": "no-store" } });
}
