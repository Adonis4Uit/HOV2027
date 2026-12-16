// hov-import — copies generated images (Higgsfield CDN) into Storage bucket "media" under gen/…
// Called from the database (pg_net) with header x-hov-key = Vault secret hov_mail_key.
// Body: { items: [{ url, path }] } → { done: [{ path, url, bytes }], failed: [...] }
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ALLOWED = ["d8j0ntlcm91z4.cloudfront.net", "d2ol7oe51mr4n9.cloudfront.net", "cdn.higgsfield.ai", "higgsfield.ai"];

const TYPES: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", glb: "model/gltf-binary" };

Deno.serve(async (req) => {
  const { data: key } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
  if (!key || req.headers.get("x-hov-key") !== key) return Response.json({ error: "key" }, { status: 401 });
  const { items } = (await req.json()) as { items: { url: string; path: string }[] };
  const done: unknown[] = [];
  const failed: unknown[] = [];
  for (const it of items ?? []) {
    try {
      const u = new URL(it.url);
      if (!ALLOWED.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) throw new Error("host");
      if (!/^gen\/[a-z0-9/_.-]+$/.test(it.path)) throw new Error("path");
      const r = await fetch(u);
      if (!r.ok) throw new Error("fetch " + r.status);
      const buf = new Uint8Array(await r.arrayBuffer());
      const ext = it.path.split(".").pop() ?? "";
      const type = TYPES[ext] ?? r.headers.get("content-type") ?? "image/png";
      const { error } = await db.storage.from("media").upload(it.path, buf, { contentType: type, upsert: true, cacheControl: "31536000" });
      if (error) throw error;
      done.push({ path: it.path, bytes: buf.length, url: db.storage.from("media").getPublicUrl(it.path).data.publicUrl });
    } catch (e) {
      failed.push({ path: it.path, error: String((e as Error).message ?? e) });
    }
  }
  return Response.json({ done, failed });
});
