import { findText, type Lg, pageLinks, pageParts, pageSlots } from "@/lib/page-edit";
import { pageGaps } from "@/lib/page-gaps";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/supabase/server";
import { roleOf } from "@/lib/team";

export const dynamic = "force-dynamic";
/** GET /api/admin/page-edit?op=me|text|slots|page&l=it&p=/tarot&t=… — only for administrators (F12). */
export async function GET(req: Request) {
  const { supabase, user, profile } = await getSession();
  if (!user || roleOf(profile) !== "admin" || (await getSettings()).features.pageEdit === false) return Response.json({ error: "forbidden" }, { status: 403, headers: { "Cache-Control": "no-store" } });
  const q = new URL(req.url).searchParams, l = q.get("l"), lang = (l === "en" || l === "it" ? l : "pl") as Lg, p = q.get("p") ?? "/", path = /^\/[\w\-/.%]*$/.test(p) && p.length < 200 ? p.replace(/(.)\/+$/, "$1") : "/", op = q.get("op");
  const say = (x: unknown) => Response.json(x, { headers: { "Cache-Control": "no-store" } });
  if (op === "me") return say({ ok: true });
  if (op === "text") return say({ found: await findText(supabase, (q.get("t") ?? "").slice(0, 1500), lang, path) });
  if (op === "gaps") return say({ gaps: await pageGaps(supabase, path) });
  if (op === "slots") return say(await pageSlots(supabase));
  if (op === "page") return say({ ...(await pageParts(path, lang)), links: await pageLinks(supabase, path) });
  return Response.json({ error: "op" }, { status: 400 });
}
