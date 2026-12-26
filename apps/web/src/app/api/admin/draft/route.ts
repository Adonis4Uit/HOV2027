import { revalidatePath } from "next/cache";
import { draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/supabase/server";

/** E23: opens and closes the draft in this browser, publishes everything together, throws one change (or all) away. Administrators only, also in the database. */
export const dynamic = "force-dynamic";
const no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  const { supabase, profile } = await getSession();
  if (profile?.role !== "admin") return no("forbidden", 403);
  const b = (await req.json().catch(() => null)) as { op?: string; what?: string; key?: string; lang?: string } | null, mode = await draftMode(), db = supabase.from("site_drafts" as never);
  if (b?.op === "off") { mode.disable(); return NextResponse.json({ ok: true }); }
  if (b?.op === "on") {
    const { error } = await db.select("key").limit(1);
    if (error) return no("no_db", 409);
    mode.enable(); return NextResponse.json({ ok: true });
  }
  if (b?.op === "drop") {
    const q = db.delete(), { error } = b.key ? await q.eq("what", String(b.what)).eq("key", String(b.key)).eq("lang", String(b.lang ?? "")) : await q.in("what", ["text", "setting", "media"]);
    return error ? no(error.message, 500) : NextResponse.json({ ok: true });
  }
  if (b?.op === "publish") {
    const { data, error } = await supabase.rpc("publish_drafts" as never);
    if (error) return no(error.message, 500);
    mode.disable();
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, n: Number(data) });
  }
  return no("op");
}
