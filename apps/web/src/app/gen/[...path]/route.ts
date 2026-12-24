/**
 * /gen/<path> — the house's own pictures, videos and 3D models (heroes, planets, decor, try-on samples, charms…).
 * The code always points here; this route sends the visitor to the copy chosen in Admin › File manager ›
 * «Use the files from»: the site server (/files/media/gen/…), Supabase Storage, or Mix (server first, else Supabase).
 * With «server» or «mix» a file the server does not have yet is copied here once, the first time somebody asks for it
 * (24/12/2026: after every deploy the picture cache of the site starts empty and took the same big files from Supabase
 * again and again, 1–1.5 GB a day). If the copy fails, Supabase is used, so nothing ever breaks.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { abs, clean } from "@/lib/files/store";
import { SERVER_ONLY } from "@/lib/media-defaults";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site-url";
import { SUPABASE_URL } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const seen = new Map<string, { ok: boolean; at: number }>(), copying = new Map<string, Promise<boolean>>();
async function onServer(rel: string) {
  const c = seen.get(rel);
  if (c && Date.now() - c.at < 600_000) return c.ok;
  const ok = await fs.stat(abs("public", `media/gen/${rel}`)).then((s) => s.isFile() && s.size > 0).catch(() => false);
  seen.set(rel, { ok, at: Date.now() });
  return ok;
}

/** One copy at a time for each file: written beside it and renamed, so nobody ever reads half a picture. */
function copyHere(rel: string, from: string): Promise<boolean> {
  const busy = copying.get(rel);
  if (busy) return busy;
  const job = (async () => {
    const to = abs("public", `media/gen/${rel}`), part = `${to}.part-${process.pid}-${Date.now()}`;
    try {
      const r = await fetch(from, { cache: "no-store", signal: AbortSignal.timeout(60_000) });
      if (!r.ok || /text\/html|application\/json/.test(r.headers.get("content-type") ?? "")) return false;
      const b = Buffer.from(await r.arrayBuffer()), size = Number(r.headers.get("content-length") ?? 0);
      if (!b.length || (size && !r.headers.get("content-encoding") && size !== b.length)) return false;
      await fs.mkdir(path.dirname(to), { recursive: true });
      await fs.writeFile(part, b);
      await fs.rename(part, to);
      seen.set(rel, { ok: true, at: Date.now() });
      return true;
    } catch {
      await fs.unlink(part).catch(() => null);
      return false;
    }
  })().finally(() => copying.delete(rel));
  copying.set(rel, job);
  return job;
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = clean((await params).path.map(decodeURIComponent).join("/"));
  if (!rel) return new Response("not found", { status: 404 });
  const enc = rel.split("/").map(encodeURIComponent).join("/");
  const area = /^(tryon|app)\//.test(rel) ? "app" : "site";
  const far = `${SUPABASE_URL}/storage/v1/object/public/media/gen/${enc}`;
  let to = far;
  try {
    if (SERVER_ONLY.test(rel) || (await getSettings()).filesUse[area] !== "supabase") {
      if ((await onServer(rel)) || (/\.[a-z0-9]{2,5}$/i.test(rel) && (await copyHere(rel, far)))) to = `${SITE_URL}/files/media/gen/${enc}`;
    }
  } catch {
    /* Supabase copy */
  }
  return new Response(null, { status: 307, headers: { Location: to, "Cache-Control": "public, max-age=600" } });
}
