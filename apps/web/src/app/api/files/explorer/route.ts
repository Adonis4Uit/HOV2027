/**
 * POST /api/files/explorer — extra operations of the advanced File manager (administrators only). JSON body { op, … }:
 *   code     { path }                      → { dirs, files } of the site's code folder (read only; secrets hidden)
 *   read     { source, path }              → { text, size, mime } of a text file (≤ 1.5 MB)
 *   write    { source, path, text }        saves a text file (server, media, social — never the code)
 *   rename   { source, from, to }          renames / moves a file (server, media, social)
 *   usage    { needle }                    → where the file is used (settings, image slots, products, articles…)
 * source: server | media | social | code. Listing, upload, delete, ZIP and trash stay on /api/files/admin.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { staff } from "@/lib/files/auth";
import { abs, clean, mimeOf, move, overwrite, put } from "@/lib/files/store";
import { SUPABASE_URL } from "@/lib/supabase/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const j = (v: unknown, status = 200) => Response.json(v, { status, headers: { "Cache-Control": "no-store" } });
const pubUrl = (bucket: string, p: string) => `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${p.split("/").map(encodeURIComponent).join("/")}`;

/** The site's code: the folder of the running build (…/nodejs), or HOV_CODE_DIR. */
function codeRoot(): string {
  if (process.env.HOV_CODE_DIR) return process.env.HOV_CODE_DIR;
  const cwd = process.cwd();
  const i = cwd.indexOf(`${path.sep}.next${path.sep}standalone`);
  const web = i > 0 ? cwd.slice(0, i) : cwd;
  return path.resolve(web, /apps[\\/]web$/.test(web) ? "../.." : ".");
}
/** Never listed nor opened: keys, environment files, signing keys, git internals. */
const SECRET = /(^|\/)(\.env[^/]*|\.git|\.npmrc|\.netrc|id_rsa[^/]*|[^/]*\.(pem|key|p12|pfx|jks|keystore)|keystore\.properties|credentials[^/]*\.json|service-account[^/]*\.json)$/i;
const TEXT = /\.(txt|md|mdx|json|jsonc|js|mjs|cjs|ts|tsx|jsx|css|scss|html|htm|xml|svg|yml|yaml|toml|ini|csv|tsv|sql|sh|env\.example|gitignore|htaccess|log|ics|vtt|srt)$/i;
const isText = (p: string) => TEXT.test(p) || /(^|\/)(Dockerfile|Makefile|LICENSE|README|CHANGELOG)$/i.test(p);

function codePath(rel: string) {
  const root = codeRoot();
  const r = String(rel ?? "").replace(/\\/g, "/").split("/").filter((x) => x && x !== "." && x !== "..").join("/");
  if (SECRET.test(r) || r.split("/").some((part) => SECRET.test(part))) throw new Error("secret");
  const full = path.join(root, r);
  if (!full.startsWith(root)) throw new Error("path");
  return { full, rel: r };
}

export async function POST(req: Request) {
  const me = await staff();
  if (!me || me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const op = String(body.op ?? "");
  const source = String(body.source ?? "server");
  try {
    if (op === "code") {
      const { full, rel } = codePath(String(body.path ?? ""));
      const items = await fs.readdir(full, { withFileTypes: true });
      const dirs: unknown[] = [], files: unknown[] = [];
      for (const d of items) {
        const p = rel ? `${rel}/${d.name}` : d.name;
        if (SECRET.test(p)) continue;
        if (d.isDirectory()) dirs.push({ name: d.name, path: p, dir: true, size: 0, at: "" });
        else if (d.isFile()) {
          const st = await fs.stat(path.join(full, d.name)).catch(() => null);
          files.push({ name: d.name, path: p, dir: false, size: st?.size ?? 0, at: st?.mtime.toISOString() ?? "", mime: mimeOf(d.name) });
        }
      }
      return j({ ok: true, root: path.basename(codeRoot()), dirs, files });
    }
    if (op === "read") {
      const p = String(body.path ?? "");
      if (!isText(p)) return j({ ok: false, error: "notText" });
      let bytes: Uint8Array;
      if (source === "code") bytes = new Uint8Array(await fs.readFile(codePath(p).full));
      else if (source === "server") bytes = new Uint8Array(await fs.readFile(abs("public", p)));
      else if (source === "media" || source === "social") {
        const r = await fetch(pubUrl(source, clean(p)), { cache: "no-store" });
        if (!r.ok) return j({ ok: false, error: `http${r.status}` });
        bytes = new Uint8Array(await r.arrayBuffer());
      } else return j({ ok: false, error: "source" }, 400);
      if (bytes.byteLength > 1_500_000) return j({ ok: false, error: "tooBig" });
      return j({ ok: true, text: new TextDecoder().decode(bytes), size: bytes.byteLength, mime: mimeOf(p), readOnly: source === "code" });
    }
    if (op === "write") {
      if (source === "code") return j({ ok: false, error: "readOnly" }, 403);
      const p = clean(String(body.path ?? ""));
      if (!p || !isText(p)) return j({ ok: false, error: "notText" });
      const text = String(body.text ?? "");
      if (text.length > 1_500_000) return j({ ok: false, error: "tooBig" });
      const bytes = new TextEncoder().encode(text);
      if (source === "server") {
        await overwrite("public", p, bytes).catch(async () => { await put("public", p, bytes); });
        return j({ ok: true });
      }
      if (source === "media" || source === "social") {
        const { error } = await me.supabase.storage.from(source).upload(p, bytes, { contentType: `${mimeOf(p).startsWith("text") || mimeOf(p) === "application/octet-stream" ? "text/plain" : mimeOf(p)}; charset=utf-8`, upsert: true });
        return error ? j({ ok: false, error: error.message }) : j({ ok: true });
      }
      return j({ ok: false, error: "source" }, 400);
    }
    if (op === "rename") {
      const from = clean(String(body.from ?? "")), to = clean(String(body.to ?? ""));
      if (!from || !to || from === to) return j({ ok: false, error: "name" }, 400);
      if (source === "server") return j({ ok: true, path: await move("public", from, to) });
      if (source === "media" || source === "social") {
        const { error } = await me.supabase.storage.from(source).move(from, to);
        return error ? j({ ok: false, error: error.message }) : j({ ok: true, path: to });
      }
      return j({ ok: false, error: "readOnly" }, 403);
    }
    if (op === "usage") {
      const needle = String(body.needle ?? "").slice(0, 300);
      const { data, error } = await me.supabase.rpc("admin_file_usage" as never, { p_needle: needle } as never);
      if (error) return j({ ok: false, error: error.message });
      return j({ ok: true, places: data ?? [] });
    }
    return j({ ok: false, error: "op" }, 400);
  } catch (e) {
    return j({ ok: false, error: e instanceof Error ? e.message : "error" });
  }
}

/** GET ?path=… — the bytes of a file of the code folder (pictures, PDFs, fonts…) for the viewer. */
export async function GET(req: Request) {
  const me = await staff();
  if (!me || me.role !== "admin") return new Response("forbidden", { status: 403 });
  try {
    const { full, rel } = codePath(new URL(req.url).searchParams.get("path") ?? "");
    const st = await fs.stat(full);
    if (!st.isFile() || st.size > 60 * 1024 * 1024) return new Response("no", { status: 404 });
    const bytes = await fs.readFile(full);
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": mimeOf(rel), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox", "Content-Disposition": `inline; filename="${encodeURIComponent(path.basename(rel))}"` } });
  } catch {
    return new Response("no", { status: 404 });
  }
}
