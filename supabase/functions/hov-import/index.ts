// hov-import — copies generated images (Higgsfield CDN) into Storage bucket "media" under gen/…
// Called from the database (pg_net) with header x-hov-key = Vault secret hov_mail_key.
// Body: { items: [{ url, path }] } → { done: [{ path, url, bytes }], failed: [...] }
// Or { items: [{ url, crops: [{ path, x, y, w, h, maxW?, circle? }] }] }: cuts the panels of a generated sheet
// (fetched once) and saves each one (.jpg = JPEG 88, .png = PNG; circle = round medallion with transparent corners).
import { createClient } from "jsr:@supabase/supabase-js@2";
import { Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// solarsystemscope.com: planet maps (CC BY 4.0, based on NASA data) for the 3D planets (session 38).
// images.pexels.com: stock photos of the Venus lookbook (Pexels licence: free for commercial use, session 41).
const ALLOWED = ["d8j0ntlcm91z4.cloudfront.net", "d2ol7oe51mr4n9.cloudfront.net", "cdn.higgsfield.ai", "higgsfield.ai", "solarsystemscope.com", "images.pexels.com"];

const TYPES: Record<string, string> = { mp4: "video/mp4", webm: "video/webm", webp: "image/webp", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", glb: "model/gltf-binary" };

Deno.serve(async (req) => {
  const { data: key } = await db.rpc("mail_secret", { p_name: "hov_mail_key" });
  if (!key || req.headers.get("x-hov-key") !== key) return Response.json({ error: "key" }, { status: 401 });
  type Crop = { path: string; x: number; y: number; w: number; h: number; maxW?: number; circle?: boolean };
  const { items } = (await req.json()) as { items: { url: string; path?: string; crops?: Crop[] }[] };
  const done: unknown[] = [];
  const failed: unknown[] = [];
  for (const it of items ?? []) {
    try {
      const u = new URL(it.url);
      if (!ALLOWED.some((h) => u.hostname === h || u.hostname.endsWith("." + h))) throw new Error("host");
      if (it.crops?.length) {
        const r0 = await fetch(u);
        if (!r0.ok) throw new Error("fetch " + r0.status);
        const sheet = await Image.decode(new Uint8Array(await r0.arrayBuffer()));
        for (const c of it.crops) {
          try {
            if (!/^gen\/[a-z0-9/_.-]+\.(jpg|png)$/.test(c.path)) throw new Error("path");
            let im = sheet.clone().crop(Math.max(0, Math.round(c.x)), Math.max(0, Math.round(c.y)), Math.round(c.w), Math.round(c.h));
            if (c.maxW && im.width > c.maxW) im = im.resize(c.maxW, Image.RESIZE_AUTO);
            if (c.circle) im = im.cropCircle();
            const png = c.path.endsWith(".png");
            const buf = png ? await im.encode(1) : await im.encodeJPEG(88);
            const { error } = await db.storage.from("media").upload(c.path, buf, { contentType: png ? "image/png" : "image/jpeg", upsert: true, cacheControl: "31536000" });
            if (error) throw error;
            done.push({ path: c.path, bytes: buf.length });
          } catch (e) {
            failed.push({ path: c.path, error: String((e as Error).message ?? e) });
          }
        }
        continue;
      }
      if (!it.path || !/^gen\/[a-z0-9/_.-]+$/.test(it.path)) throw new Error("path");
      const r = await fetch(u);
      if (!r.ok) throw new Error("fetch " + r.status);
      const buf = new Uint8Array(await r.arrayBuffer());
      const ext = it.path!.split(".").pop() ?? "";
      const type = TYPES[ext] ?? r.headers.get("content-type") ?? "image/png";
      const { error } = await db.storage.from("media").upload(it.path!, buf, { contentType: type, upsert: true, cacheControl: "31536000" });
      if (error) throw error;
      done.push({ path: it.path, bytes: buf.length, url: db.storage.from("media").getPublicUrl(it.path!).data.publicUrl });
    } catch (e) {
      failed.push({ path: it.path, error: String((e as Error).message ?? e) });
    }
  }
  return Response.json({ done, failed });
});
