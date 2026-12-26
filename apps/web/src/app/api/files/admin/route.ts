/**
 * POST /api/files/admin — the File manager (staff only). JSON body { op, … }:
 *   list      { store, path }            → { dirs, files }      store: server | private | media | social
 *   totals    {}                         → totals of the four stores
 *   mkdir     { store, path }            (server stores)
 *   delete    { store, paths[] }
 *   move      { store, from, to }        (server stores)
 *   copy      { items: [{ store, path }], to: "server" | "media", dir?, relink? }
 *             copies without duplicates (same content already there = reused); relink = use the new place everywhere
 *   sign      { path }                   → a 1-hour link to a private file
 * POST /api/files/admin?op=zip  (form field `items` = JSON [{ store, path }]) → a .zip of the files.
 * POST /api/files/admin?op=upload  (multipart: file, store, dir) → stores uploads.
 */
import { createHash } from "node:crypto";
import { staff, vaultOk, vaultSign } from "@/lib/files/auth";
import { clean, list, mimeOf, mkdir, move, put, read, remove, totals, walk, type Scope } from "@/lib/files/store";
import { USE_AREAS, useAreaOf, type UseArea } from "@/lib/files-settings";
import { zip } from "@/lib/files/zip";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { SITE_URL } from "@/lib/site-url";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Store = "server" | "private" | "media" | "social";
const STORES: Store[] = ["server", "private", "media", "social"];
const scopeOf = (s: Store): Scope => (s === "private" ? "private" : "public");
const isServer = (s: Store) => s === "server" || s === "private";
const pubUrl = (bucket: string, p: string) => `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${p.split("/").map(encodeURIComponent).join("/")}`;
const j = (v: unknown, status = 200) => Response.json(v, { status, headers: { "Cache-Control": "no-store" } });

async function bytesOf(store: Store, p: string): Promise<Uint8Array> {
  if (isServer(store)) return read(scopeOf(store), p);
  const r = await fetch(pubUrl(store, p), { cache: "no-store" });
  if (!r.ok) throw new Error(`download ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

export async function POST(req: Request) {
  const u = new URL(req.url);
  const qop = u.searchParams.get("op");
  const me = await staff(qop === "auto");
  if (!me) return j({ ok: false, error: "forbidden" }, 403);

  if (qop === "zip") {
    const form = await req.formData();
    let items: { store: Store; path: string }[] = [];
    try { items = JSON.parse(String(form.get("items") ?? "[]")); } catch { /* empty */ }
    items = items.filter((x) => STORES.includes(x.store)).slice(0, 400);
    if (items.some((x) => x.store === "private") && (me.role !== "admin" || !(await vaultOk(me.supabase, me.user.id, form.get("vaultPw"))))) return j({ ok: false, error: "vault" }, 403);
    const files: { name: string; data: Uint8Array }[] = [];
    let size = 0;
    for (const x of items) {
      try {
        const data = await bytesOf(x.store, x.path);
        size += data.length;
        if (size > 400 * 1024 * 1024) break;
        files.push({ name: `${x.store}/${clean(x.path)}`, data });
      } catch { /* skipped */ }
    }
    const out = zip(files);
    const name = `house-of-venus-${new Date().toISOString().slice(0, 10)}.zip`;
    return new Response(out as unknown as BodyInit, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" } });
  }

  if (qop === "auto") {
    // An upload of a dashboard field: goes where «Where to save» says for its area (server falls back to Supabase).
    const form = await req.formData();
    const f = form.get("file");
    const rel = clean(String(form.get("path") ?? ""));
    const area = form.get("area") === "app" ? "app" : "site";
    if (!(f instanceof File) || !rel || f.size > 60 * 1024 * 1024) return j({ ok: false, error: "file" }, 400);
    if (!/admin|shop_manager|editor/.test(me.role) && !(area === "site" && /^products\//.test(rel) && /^(image|video)\//.test(f.type))) return j({ ok: false, error: "forbidden" }, 403);
    const data = new Uint8Array(await f.arrayBuffer());
    const { getSettings } = await import("@/lib/settings");
    const where = (await getSettings()).files[area];
    if (where === "server") {
      const r = await put("public", `${area}/${rel}`, data).catch(() => null);
      if (r?.url) return j({ ok: true, url: `${SITE_URL}${r.url}`, store: "server", dup: r.dup });
    }
    const up = await me.supabase.storage.from("media").upload(rel, data, { contentType: f.type || mimeOf(rel), cacheControl: "31536000", upsert: false });
    if (up.error) return j({ ok: false, error: up.error.message });
    return j({ ok: true, url: pubUrl("media", rel), store: "supabase" });
  }

  if (qop === "upload") {
    const form = await req.formData();
    const store = (String(form.get("store") ?? "server") as Store);
    const dir = clean(String(form.get("dir") ?? ""));
    if (!STORES.includes(store)) return j({ ok: false, error: "store" }, 400);
    if (store === "private" && (me.role !== "admin" || !(await vaultOk(me.supabase, me.user.id, form.get("vaultPw"))))) return j({ ok: false, error: "vault" }, 403);
    const out: { name: string; path: string; url?: string; dup: boolean }[] = [];
    for (const f of form.getAll("file")) {
      if (!(f instanceof File) || f.size > 60 * 1024 * 1024) continue;
      const data = new Uint8Array(await f.arrayBuffer());
      const rel = clean(`${dir}/${f.name}`);
      if (isServer(store)) {
        const r = await put(scopeOf(store), rel, data);
        out.push({ name: f.name, path: r.path, url: r.url, dup: r.dup });
      } else {
        const md5 = createHash("md5").update(data).digest("hex");
        const { data: had } = await me.supabase.rpc("admin_files_find", { p_bucket: store, p_md5: md5 });
        if (had) { out.push({ name: f.name, path: String(had), url: pubUrl(store, String(had)), dup: true }); continue; }
        const up = await me.supabase.storage.from(store).upload(rel, data, { contentType: f.type || mimeOf(f.name), upsert: false });
        if (!up.error) out.push({ name: f.name, path: rel, url: pubUrl(store, rel), dup: false });
      }
    }
    return j({ ok: true, files: out });
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const op = String(body.op ?? "");
  const store = String(body.store ?? "server") as Store;
  if (!["totals", "copy", "sign", "moved", "cleanup", "use", "usestate", "where", "report"].includes(op) && !STORES.includes(store)) return j({ ok: false, error: "store" }, 400);
  // The private vault folder: administrators who own the vault, with its password (asked again after 10 minutes).
  if ((store === "private" || op === "sign") && op !== "totals" && (me.role !== "admin" || !(await vaultOk(me.supabase, me.user.id, body.vaultPw)))) return j({ ok: false, error: "vault" }, 403);

  try {
    if (op === "list") {
      const p = clean(String(body.path ?? ""));
      if (isServer(store)) return j({ ok: true, ...(await list(scopeOf(store), p)) });
      const { data, error } = await me.supabase.rpc("admin_files_list", { p_bucket: store, p_prefix: p });
      if (error) return j({ ok: false, error: error.message });
      const d = data as { dirs: { name: string; count: number; size: number }[]; files: { name: string; path: string; size: number; mime: string; at: string }[] };
      return j({
        ok: true,
        dirs: d.dirs.map((x) => ({ name: x.name, path: clean(`${p}/${x.name}`), dir: true, size: Number(x.size ?? 0), count: x.count, at: "" })),
        files: d.files.map((x) => ({ name: x.name, path: x.path, dir: false, size: Number(x.size ?? 0), mime: x.mime, at: x.at, url: pubUrl(store, x.path) })),
      });
    }
    if (op === "totals") {
      const [s, pv, m, so] = await Promise.all([
        totals("public"), me.role === "admin" ? totals("private") : Promise.resolve({ count: 0, size: 0 }),
        me.supabase.rpc("admin_files_list", { p_bucket: "media", p_prefix: "" }), me.supabase.rpc("admin_files_list", { p_bucket: "social", p_prefix: "" }),
      ]);
      const tot = (r: { data: unknown }) => ((r.data as { total?: { count: number; size: number } } | null)?.total ?? { count: 0, size: 0 });
      return j({ ok: true, server: s, private: pv, media: tot(m), social: tot(so) });
    }
    if (op === "report") {
      // Overview of a bucket: folders, types, biggest, duplicates, uploads not found anywhere (admins).
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const b = body.bucket === "social" ? "social" : "media";
      const { data, error } = await me.supabase.rpc("admin_files_report", { p_bucket: b, p_keep: [] });
      if (error) return j({ ok: false, error: error.message });
      return j({ ok: true, report: data });
    }
    if (op === "trash" || op === "untrash") {
      // Move files of a bucket to (or back from) its «trash/» folder: nothing is lost until the trash is emptied.
      if (me.role !== "admin" || isServer(store)) return j({ ok: false, error: "forbidden" }, 403);
      const paths = (Array.isArray(body.paths) ? body.paths : []).map(String).slice(0, 300);
      let n = 0;
      for (const p of paths) {
        const from = clean(p), to = op === "trash" ? `trash/${from}` : from.replace(/^trash\//, "");
        if (from === to) continue;
        const { error } = await me.supabase.storage.from(store).move(from, to);
        if (!error) n++;
      }
      return j({ ok: true, n });
    }
    if (op === "mkdir") {
      if (!isServer(store)) return j({ ok: false, error: "store" }, 400);
      await mkdir(scopeOf(store), String(body.path ?? ""));
      return j({ ok: true });
    }
    if (op === "move") {
      if (!isServer(store)) return j({ ok: false, error: "store" }, 400);
      const to = await move(scopeOf(store), String(body.from ?? ""), String(body.to ?? ""));
      return j({ ok: true, path: to });
    }
    if (op === "delete") {
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const paths = (Array.isArray(body.paths) ? body.paths : []).map(String).slice(0, 500);
      if (isServer(store)) { for (const p of paths) await remove(scopeOf(store), p); }
      else { const { error } = await me.supabase.storage.from(store).remove(paths); if (error) return j({ ok: false, error: error.message }); }
      return j({ ok: true, n: paths.length });
    }
    if (op === "all") {
      // Everything of a bucket not moved yet (for «Move everything to the server»).
      if (me.role !== "admin" || (store !== "media" && store !== "social")) return j({ ok: false, error: "forbidden" }, 403);
      const { data, error } = await me.supabase.rpc("admin_files_all", { p_bucket: store });
      if (error) return j({ ok: false, error: error.message });
      return j({ ok: true, items: (data ?? []) as { name: string; size: number }[] });
    }
    if (op === "use") {
      // «Use the files from»: switches the addresses of one category between the Supabase copy and the server copy
      // (copies on the server keep the bucket path: files/media/<path>, files/social/<path>). In batches of 150.
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const area = String(body.area ?? "") as UseArea;
      const want = body.to === "server" ? "server" : body.to === "mix" ? "mix" : "supabase";
      const to = want === "supabase" ? "supabase" : "server";
      if (!USE_AREAS.includes(area)) return j({ ok: false, error: "area" }, 400);
      const offset = Math.max(0, Number(body.offset) || 0);
      const all: { bucket: string; path: string; srv: string }[] = [];
      for (const b of ["media", "social"]) for (const p of await walk("public", b)) { const rest = p.slice(b.length + 1); if (useAreaOf(b, rest) === area) all.push({ bucket: b, path: rest, srv: p }); }
      const batch = all.slice(offset, offset + 150);
      const pairs = batch.map((x) => {
        const sup = pubUrl(x.bucket, x.path), srv = `${SITE_URL}/files/${x.srv.split("/").map(encodeURIComponent).join("/")}`;
        return to === "server" ? { o: sup, n: srv, op: x.path, np: `srv:${x.srv}` } : { o: srv, n: sup, op: `srv:${x.srv}`, np: x.path };
      });
      const { data, error } = await me.supabase.rpc("admin_files_relink_many", { p_pairs: pairs });
      if (error) return j({ ok: false, error: error.message });
      const next = offset + batch.length;
      if (next >= all.length) {
        const { getSettings } = await import("@/lib/settings");
        const cur = (await getSettings()).filesUse;
        // Server or Mix: if some files of this category exist only in Supabase, the category is really «Mix».
        let val: string = want;
        if (want !== "supabase") {
          const srvSet = new Set(all.map((x) => `${x.bucket}/${x.path}`));
          let supOnly = 0;
          for (const b of ["media", "social"]) {
            const { data: names } = await me.supabase.rpc("admin_storage_paths" as never, { p_bucket: b } as never);
            for (const n of ((names ?? []) as unknown as string[])) if (useAreaOf(b, n) === area && !srvSet.has(`${b}/${n}`)) supOnly++;
          }
          val = supOnly > 0 ? "mix" : "server";
        }
        await me.supabase.from("site_settings").upsert({ key: "files_use", value: { ...cur, [area]: val } });
        const { revalidatePath } = await import("next/cache");
        revalidatePath("/", "layout");
      }
      let now: string | undefined;
      if (next >= all.length) { const { getSettings } = await import("@/lib/settings"); now = (await getSettings()).filesUse[area]; }
      return j({ ok: true, total: all.length, done: next, rows: Number((data as { rows?: number } | null)?.rows ?? 0), finished: next >= all.length, now });
    }
    if (op === "usestate") {
      // How many files of each category are in Supabase only, on the server only, or in both places.
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const out: Record<string, { sup: number; srv: number; both: number }> = {};
      for (const a of USE_AREAS) out[a] = { sup: 0, srv: 0, both: 0 };
      const srvSet = new Set<string>();
      for (const b of ["media", "social"]) for (const p of await walk("public", b)) srvSet.add(p);
      const supSet = new Set<string>();
      for (const b of ["media", "social"]) {
        const { data: names } = await me.supabase.rpc("admin_storage_paths" as never, { p_bucket: b } as never);
        for (const n of ((names ?? []) as unknown as string[])) supSet.add(`${b}/${n}`);
      }
      for (const k of new Set([...srvSet, ...supSet])) {
        const b = k.split("/")[0] ?? "", rest = k.slice(b.length + 1), a = useAreaOf(b, rest);
        if (!out[a]) continue;
        if (srvSet.has(k) && supSet.has(k)) out[a].both++; else if (srvSet.has(k)) out[a].srv++; else out[a].sup++;
      }
      return j({ ok: true, areas: out });
    }
    if (op === "where") {
      // Where a picture really is: its two possible copies (Supabase media and the site server), sizes, and what a
      // /gen/... address serves now. For the info sheet of Admin › Images (and the duplicate check).
      const raw = String(body.url ?? "");
      const SUPA = `${SUPABASE_URL}/storage/v1/object/public/media/`;
      let rel = "";
      let kind: "supabase" | "server" | "gen" | "site" | "other" = "other";
      const u = raw.replace(/^https?:\/\/(www\.)?houseofvenus\.pl/, "");
      if (raw.startsWith(SUPA)) { kind = "supabase"; rel = decodeURIComponent(raw.slice(SUPA.length).split("?")[0] ?? ""); }
      else if (u.startsWith("/files/media/")) { kind = "server"; rel = decodeURIComponent(u.slice("/files/media/".length).split("?")[0] ?? ""); }
      else if (u.startsWith("/gen/")) { kind = "gen"; rel = `gen/${decodeURIComponent(u.slice(5).split("?")[0] ?? "")}`; }
      else if (u.startsWith("/")) kind = "site";
      rel = clean(rel);
      const head = async (url: string) => { const r = await fetch(url, { method: "HEAD", cache: "no-store" }).catch(() => null); return r?.ok ? Number(r.headers.get("content-length") ?? 0) : -1; };
      const { stat } = await import("node:fs/promises");
      const { abs: absPath } = await import("@/lib/files/store");
      const srv = rel ? await stat(absPath("public", `media/${rel}`)).then((x) => x.size).catch(() => -1) : -1;
      const sup = rel ? await head(pubUrl("media", rel)) : -1;
      let serves: "server" | "supabase" | null = null;
      if (kind === "gen") {
        const { getSettings } = await import("@/lib/settings");
        const area = /^gen\/(tryon|app)\//.test(rel) ? "app" : "site";
        serves = (await getSettings()).filesUse[area] !== "supabase" && srv >= 0 ? "server" : "supabase";
      }
      return j({
        ok: true, kind, path: rel || null, serves,
        server: { exists: srv >= 0, size: srv >= 0 ? srv : null, url: rel ? `${SITE_URL}/files/media/${rel.split("/").map(encodeURIComponent).join("/")}` : null },
        supabase: { exists: sup >= 0, size: sup >= 0 ? sup : null, url: rel ? pubUrl("media", rel) : null },
      });
    }
    if (op === "moved") {
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const { data } = await me.supabase.from("file_moves").select("id, old_url, new_url, old_bucket, old_path, rows, at, cleaned_at").order("at", { ascending: false }).limit(2000);
      return j({ ok: true, moves: data ?? [] });
    }
    if (op === "cleanup") {
      // Removes from Supabase the old copies of files already moved (and used) elsewhere. Admins only.
      if (me.role !== "admin") return j({ ok: false, error: "forbidden" }, 403);
      const { data } = await me.supabase.from("file_moves").select("id, old_bucket, old_path, new_url").is("cleaned_at", null).not("old_bucket", "is", null).limit(300);
      const rows = (data ?? []) as { id: number; old_bucket: string; old_path: string; new_url: string }[];
      // Only when the new copy answers.
      const ok: typeof rows = [];
      for (const r of rows) { const h = await fetch(r.new_url, { method: "HEAD", cache: "no-store" }).catch(() => null); if (h?.ok) ok.push(r); }
      for (const b of ["media", "social"]) {
        const paths = ok.filter((r) => r.old_bucket === b).map((r) => r.old_path);
        for (let i = 0; i < paths.length; i += 100) await me.supabase.storage.from(b).remove(paths.slice(i, i + 100));
      }
      if (ok.length) await me.supabase.rpc("admin_files_cleaned", { p_ids: ok.map((r) => r.id) });
      return j({ ok: true, removed: ok.length, skipped: rows.length - ok.length });
    }
    if (op === "sign") {
      const paths = (Array.isArray(body.paths) ? body.paths : [body.path]).map((x) => clean(String(x ?? ""))).filter(Boolean).slice(0, 200);
      const urls = await vaultSign(me.supabase, String(body.vaultPw), paths);
      if (!urls.length) return j({ ok: false, error: "vault" });
      return j({ ok: true, urls, url: urls[0] });
    }
    if (op === "copy") {
      const to = String(body.to ?? "server") as Store;
      if (to !== "server" && to !== "media") return j({ ok: false, error: "store" }, 400);
      const relink = body.relink === true && me.role === "admin";
      const dir = clean(String(body.dir ?? ""));
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 200) as { store: Store; path: string }[];
      const out: { from: string; path?: string; url?: string; dup?: boolean; error?: string; relinked?: number }[] = [];
      for (const x of items) {
        if (!STORES.includes(x.store) || x.store === "private" || x.store === to) { out.push({ from: x.path, error: "store" }); continue; }
        try {
          const data = await bytesOf(x.store, x.path);
          const rel = clean(dir ? `${dir}/${x.path.split("/").pop()}` : isServer(to) ? `${x.store}/${x.path}` : x.path);
          let path = rel, url = "", dup = false;
          if (to === "server") {
            const r = await put("public", rel, data);
            path = r.path; url = `${SITE_URL}${r.url}`; dup = r.dup;
          } else {
            const md5 = createHash("md5").update(data).digest("hex");
            const { data: had } = await me.supabase.rpc("admin_files_find", { p_bucket: "media", p_md5: md5 });
            if (had) { path = String(had); dup = true; }
            else {
              const up = await me.supabase.storage.from("media").upload(rel, data, { contentType: mimeOf(rel), upsert: false });
              if (up.error && !/exists/i.test(up.error.message)) throw new Error(up.error.message);
            }
            url = pubUrl("media", path);
          }
          let relinked: number | undefined;
          if (relink) {
            const oldUrl = isServer(x.store) ? `${SITE_URL}/files/${x.path.split("/").map(encodeURIComponent).join("/")}` : pubUrl(x.store, x.path);
            const { data: rl } = await me.supabase.rpc("admin_files_relink", { p_old: oldUrl, p_new: url, p_old_path: isServer(x.store) ? `srv:${x.path}` : x.path, p_new_path: to === "server" ? `srv:${path}` : path });
            relinked = Number((rl as { rows?: number } | null)?.rows ?? 0);
            await me.supabase.rpc("admin_files_moved", { p_old: oldUrl, p_new: url, p_bucket: isServer(x.store) ? null : x.store, p_path: x.path, p_rows: relinked });
          }
          out.push({ from: x.path, path, url, dup, relinked });
        } catch (e) {
          out.push({ from: x.path, error: e instanceof Error ? e.message : "error" });
        }
      }
      return j({ ok: true, files: out });
    }
  } catch (e) {
    return j({ ok: false, error: e instanceof Error ? e.message : "error" }, 500);
  }
  return j({ ok: false, error: "op" }, 400);
}
