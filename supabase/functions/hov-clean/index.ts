// hov-clean — removes the public leftovers of private AI images (session 29).
// An image made private while stored on the site server kept its old public copy in media/ai/<month>/; the library
// listed it as a loose file, so «Make private» seemed to do nothing. Called from the database (pg_net) with
// header x-hov-key = Vault secret hov_mail_key. Returns what it removed.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  const { data: key } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
  if (!key || req.headers.get("x-hov-key") !== key) return Response.json({ error: "key" }, { status: 401 });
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
  return Response.json({ ok: true, removed });
});
