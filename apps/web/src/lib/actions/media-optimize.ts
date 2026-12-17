"use server";
import { getAdmin } from "@/lib/admin";

const BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://kwtphyuywrnlxulanqsd.supabase.co"}/storage/v1/object/public/media/`;

/** The heavy pictures in Storage (over 700 KB), biggest first. */
export async function heavyMedia(): Promise<{ ok: boolean; list: { name: string; size: number }[]; error?: string }> {
  const { allowed, supabase } = await getAdmin();
  if (!allowed("media")) return { ok: false, list: [], error: "forbidden" };
  const { data, error } = await supabase.rpc("admin_heavy_media", { p_min: 700000 });
  if (error) return { ok: false, list: [], error: error.message };
  return { ok: true, list: ((data ?? []) as { name: string; size: number }[]).map((x) => ({ name: x.name, size: Number(x.size) })) };
}

/**
 * Makes a few Storage pictures lighter in place (same address, so every page that uses them keeps working):
 * at most 2560 px, WebP at quality 88, transparency kept. A file is replaced only if it gets at least 25% smaller.
 */
export async function optimizeMedia(names: string[]): Promise<{ ok: boolean; done: { name: string; before: number; after: number }[]; error?: string }> {
  const { allowed, supabase } = await getAdmin();
  if (!allowed("media")) return { ok: false, done: [], error: "forbidden" };
  const sharp = (await import("sharp")).default;
  const done: { name: string; before: number; after: number }[] = [];
  for (const name of names.slice(0, 4)) {
    try {
      const r = await fetch(BASE + name.split("/").map(encodeURIComponent).join("/"), { cache: "no-store" });
      if (!r.ok) continue;
      const src = Buffer.from(await r.arrayBuffer());
      const out = await sharp(src, { limitInputPixels: 120_000_000 }).rotate().resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true }).webp({ quality: 88, effort: 4 }).toBuffer();
      if (out.length > src.length * 0.75) { done.push({ name, before: src.length, after: src.length }); continue; }
      const { error } = await supabase.storage.from("media").update(name, out, { contentType: "image/webp", cacheControl: "31536000", upsert: true });
      if (error) return { ok: false, done, error: error.message };
      // The copy on the site server (File manager: files/media/<same path>) gets the same lighter picture.
      try { const { overwrite } = await import("@/lib/files/store"); await overwrite("public", `media/${name}`, new Uint8Array(out)); } catch { /* no server copy */ }
      done.push({ name, before: src.length, after: out.length });
    } catch (e) {
      return { ok: false, done, error: e instanceof Error ? e.message : String(e) };
    }
  }
  return { ok: true, done };
}
