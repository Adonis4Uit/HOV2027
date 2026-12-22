import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The contents of the site, never the people: no customers, orders, letters or keys. */
const TABLES = ["site_settings", "site_content", "site_messages", "site_media", "site_pages", "articles", "products", "product_prices", "product_categories", "tarot_decks", "auctions", "discount_codes", "editorial_items"] as const;
const SECRET = /secret|token|passw|api_?key|private_?key|service_?role|^key$/i;
/** Anything that looks like a key is left out, however deep it is. */
const clean = (v: unknown): unknown => Array.isArray(v) ? v.map(clean) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).filter(([k, x]) => !(SECRET.test(k) && typeof x === "string")).map(([k, x]) => [k, clean(x)])) : v;

export async function GET() {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const out: Record<string, unknown> = {}, skipped: string[] = [];
  for (const t of TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(t).select("*").range(from, from + 999);
      if (error) { skipped.push(t); break; }
      rows.push(...(data ?? []));
      if ((data ?? []).length < 1000) break;
    }
    // The rows of site_settings are named by a column called «key»: that one stays.
    out[t] = rows.map((r) => { const x = r as Record<string, unknown>; return "key" in x ? { ...(clean(x) as object), key: x.key } : clean(x); });
  }
  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify({ site: "houseofvenus.pl", made: new Date().toISOString(), skipped, tables: out }, null, 1), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="house-of-venus-${day}.json"`, "Cache-Control": "no-store" },
  });
}
