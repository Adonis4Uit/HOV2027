/**
 * /gen/<path> — the house's own pictures, videos and 3D models (heroes, planets, decor, try-on samples, charms…).
 * The code always points here; this route sends the visitor to the copy chosen in Admin › File manager ›
 * «Use the files from»: the site server (/files/media/gen/…), Supabase Storage, or Mix (server first, else Supabase). If the server copy is missing,
 * the Supabase one is used, so nothing ever breaks.
 */
import { promises as fs } from "node:fs";
import { abs, clean } from "@/lib/files/store";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site-url";
import { SUPABASE_URL } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Made after the import to Storage: they live on the site server only (22/12, the centred number medallions). */
const SERVER_ONLY = /^v[13]\/number\/\d+-c\.png$/;
const seen = new Map<string, { ok: boolean; at: number }>();
async function onServer(rel: string) {
  const c = seen.get(rel);
  if (c && Date.now() - c.at < 600_000) return c.ok;
  const ok = await fs.stat(abs("public", `media/gen/${rel}`)).then((s) => s.isFile()).catch(() => false);
  seen.set(rel, { ok, at: Date.now() });
  return ok;
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = clean((await params).path.map(decodeURIComponent).join("/"));
  if (!rel) return new Response("not found", { status: 404 });
  const enc = rel.split("/").map(encodeURIComponent).join("/");
  const area = /^(tryon|app)\//.test(rel) ? "app" : "site";
  let to = `${SUPABASE_URL}/storage/v1/object/public/media/gen/${enc}`;
  try {
    if ((SERVER_ONLY.test(rel) || (await getSettings()).filesUse[area] !== "supabase") && (await onServer(rel))) to = `${SITE_URL}/files/media/gen/${enc}`;
  } catch {
    /* Supabase copy */
  }
  return new Response(null, { status: 307, headers: { Location: to, "Cache-Control": "public, max-age=600" } });
}
