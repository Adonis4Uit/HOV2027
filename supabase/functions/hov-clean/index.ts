// hov-clean — removes the public leftovers of private AI images (session 29).
// An image made private while stored on the site server kept its old public copy in media/ai/<month>/; the library
// listed it as a loose file, so «Make private» seemed to do nothing. Called from the database (pg_net) with
// header x-hov-key = Vault secret hov_mail_key. Returns what it removed. Every night also the photographs of closed accounts.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

/** Photographs sent to the stylist: one folder for each order, inside the folder of the person. */
// deno-lint-ignore no-explicit-any
async function wardrobe(db: any, id: string): Promise<[string, string][]> {
  const { data } = await db.storage.from("style-photos").list(id, { limit: 200 });
  return ((data ?? []) as { name: string }[]).map((f) => ["style-photos", `${id}/${f.name}`]);
}

Deno.serve(async (req) => {
  const { data: key } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
  if (!key || req.headers.get("x-hov-key") !== key) return Response.json({ error: "key" }, { status: 401 });
  // N100: the photographs of an account that has been closed (its face, the photos of its cards, its looks and reviews). Only ids
  // written down by the database when the account went away, and only if that person really is not there any more.
  const { data: gone } = await db.from("gone_people").select("id").is("cleaned_at", null).limit(100);
  const cleaned: Record<string, number> = {};
  for (const g of gone ?? []) {
    const id = String(g.id);
    if (!/^[0-9a-f-]{36}$/.test(id)) continue;
    const { data: u, error: ue } = await db.auth.admin.getUserById(id);
    if (u?.user || (ue && ue.status !== 404)) continue; // still there, or we do not know: nothing is touched
    let n = 0, bad = false;
    for (const [bucket, folder] of [["avatars", id], ["memories", id], ["media", `looks/${id}`], ["media", `reviews/${id}`], ...(await wardrobe(db, id))] as [string, string][]) {
      const { data: files, error } = await db.storage.from(bucket).list(folder, { limit: 1000 });
      if (error) { bad = true; continue; }
      const names = (files ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`);
      if (!names.length) continue;
      const r = await db.storage.from(bucket).remove(names);
      if (r.error) bad = true; else n += names.length;
    }
    if (!bad) { cleaned[id.slice(0, 8)] = n; await db.from("gone_people").update({ cleaned_at: new Date().toISOString(), files: n }).eq("id", id); }
  }
  const { data: rows } = await db.from("ai_images").select("path").eq("private", true).limit(5000);
  const priv = new Set((rows ?? []).map((r) => String(r.path).split("/").pop()));
  const removed: string[] = [];
  const { data: months } = await db.storage.from("media").list("ai", { limit: 60 });
  for (const m of months ?? []) {
    const { data: files } = await db.storage.from("media").list(`ai/${m.name}`, { limit: 1000 });
    const gone = (files ?? []).filter((f) => priv.has(f.name)).map((f) => `ai/${m.name}/${f.name}`);
    if (gone.length) {
      const { error } = await db.storage.from("media").remove(gone);
      if (!error) removed.push(...gone);
    }
  }
  return Response.json({ ok: true, removed, cleaned });
});
