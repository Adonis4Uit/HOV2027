/**
 * The file store on the site's own server (Admin › File manager). Node only (API routes).
 * Public files: <home>/domains/houseofvenus.pl/public_html/files → served directly by the web server at /files/...
 * (that folder has its own .htaccess «PassengerEnabled off», so the Next app is not involved and deploys don't touch it).
 * Private files (vault): <home>/domains/houseofvenus.pl/private_files (outside public_html, inside the backups) → only through /api/files/p/<path>?e=&s= (signed link, checked in SQL).
 * Every write is recorded in private_files/.index.json (sha256 → path) so the same picture is never stored twice.
 */
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

export type Scope = "public" | "private";
// The account's real home (the app runs with HOME set to its own folder, so os.homedir() is not it), and folders that
// no deploy touches: ~/hov-files/public and ~/hov-files/private. public_html is rebuilt by every deploy, so the
// public folder is linked there again at each start (linkPublic) as public_html/files.
const HOME = process.env.HOV_HOME || (() => { try { return os.userInfo().homedir; } catch { return os.homedir(); } })();
export const ROOTS: Record<Scope, string> = {
  public: process.env.HOV_FILES_DIR || path.join(HOME, "hov-files/public"),
  private: process.env.HOV_PRIVATE_DIR || path.join(HOME, "hov-files/private"),
};
const WEBROOT = process.env.HOV_WEBROOT || path.join(HOME, "domains/houseofvenus.pl/public_html");
export const PUBLIC_BASE = "/files";
const INDEX = path.join(ROOTS.private, ".index.json");
const HTACCESS = "PassengerEnabled off\nOptions -Indexes +SymLinksIfOwnerMatch\n<IfModule mod_headers.c>\nHeader set Cache-Control \"public, max-age=31536000, immutable\"\n</IfModule>\n";

/** A clean relative path (no "..", no leading slash, only safe characters). */
export function clean(rel: string): string {
  const parts = String(rel ?? "").replace(/\\/g, "/").split("/").map((p) => p.trim()).filter((p) => p && p !== "." && p !== "..");
  return parts.map((p) => p.replace(/[^\p{L}\p{N}._\- ]/gu, "-").slice(0, 120)).join("/");
}
export function abs(scope: Scope, rel: string) {
  const r = clean(rel);
  const full = path.join(ROOTS[scope], r);
  if (!full.startsWith(ROOTS[scope])) throw new Error("path");
  return full;
}
export const publicUrl = (rel: string) => `${PUBLIC_BASE}/${clean(rel).split("/").map(encodeURIComponent).join("/")}`;
export const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml", mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg", pdf: "application/pdf", json: "application/json", txt: "text/plain", zip: "application/zip", glb: "model/gltf-binary" };
export const mimeOf = (name: string) => MIME[name.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

async function ensure(scope: Scope) {
  await fs.mkdir(ROOTS[scope], { recursive: true });
  if (scope === "public") {
    const h = path.join(ROOTS.public, ".htaccess");
    try { await fs.access(h); } catch { await fs.writeFile(h, HTACCESS); }
  }
}

/** public_html/files → ~/hov-files/public (served by the web server directly). Safe to call often. */
export async function linkPublic() {
  try {
    await ensure("public");
    await fs.access(WEBROOT);
    const link = path.join(WEBROOT, "files");
    const cur = await fs.readlink(link).catch(() => null);
    if (cur === ROOTS.public) return true;
    if (cur === null) { const st = await fs.lstat(link).catch(() => null); if (st) return false; }
    else await fs.unlink(link);
    await fs.symlink(ROOTS.public, link);
    return true;
  } catch {
    return false;
  }
}

type Index = Record<string, { scope: Scope; path: string }>;
let idxCache: Index | null = null;
async function readIndex(): Promise<Index> {
  if (idxCache) return idxCache;
  try { idxCache = JSON.parse(await fs.readFile(INDEX, "utf8")) as Index; } catch { idxCache = {}; }
  return idxCache;
}
async function saveIndex(i: Index) {
  idxCache = i;
  await fs.mkdir(ROOTS.private, { recursive: true });
  await fs.writeFile(INDEX, JSON.stringify(i));
}

export type Entry = { name: string; path: string; dir: boolean; size: number; at: string; url?: string; mime?: string; count?: number };

export async function list(scope: Scope, rel = ""): Promise<{ dirs: Entry[]; files: Entry[] }> {
  await ensure(scope);
  const base = abs(scope, rel);
  let items: import("node:fs").Dirent[] = [];
  try { items = await fs.readdir(base, { withFileTypes: true }); } catch { return { dirs: [], files: [] }; }
  const dirs: Entry[] = [];
  const files: Entry[] = [];
  for (const d of items) {
    if (d.name.startsWith(".")) continue;
    const p = clean(path.posix.join(clean(rel), d.name));
    const st = await fs.stat(path.join(base, d.name)).catch(() => null);
    if (!st) continue;
    if (d.isDirectory()) {
      // Files and bytes inside, all levels.
      let count = 0, size = 0;
      const deep = async (dir: string) => {
        for (const x of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
          if (x.name.startsWith(".") || count > 20000) continue;
          const f = path.join(dir, x.name);
          if (x.isDirectory()) await deep(f); else { count++; size += (await fs.stat(f).catch(() => ({ size: 0 }))).size; }
        }
      };
      await deep(path.join(base, d.name));
      dirs.push({ name: d.name, path: p, dir: true, size, at: st.mtime.toISOString(), count });
    } else files.push({ name: d.name, path: p, dir: false, size: st.size, at: st.mtime.toISOString(), mime: mimeOf(d.name), url: scope === "public" ? publicUrl(p) : undefined });
  }
  dirs.sort((a, b) => a.name.localeCompare(b.name));
  files.sort((a, b) => b.at.localeCompare(a.at));
  return { dirs, files };
}

/** Totals of a scope (files and bytes), walking at most 20 000 files. */
export async function totals(scope: Scope): Promise<{ count: number; size: number }> {
  let count = 0, size = 0;
  const walk = async (dir: string) => {
    let items: import("node:fs").Dirent[] = [];
    try { items = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const d of items) {
      if (d.name.startsWith(".") || count > 20000) continue;
      const f = path.join(dir, d.name);
      if (d.isDirectory()) await walk(f);
      else { count++; size += (await fs.stat(f).catch(() => ({ size: 0 }))).size; }
    }
  };
  await walk(ROOTS[scope]);
  return { count, size };
}

/**
 * Writes bytes. Same content already stored (anywhere in the same scope) → that file is returned, nothing new is
 * written (`dup: true`). A different file with the same name → a «-2», «-3»… name.
 */
export async function put(scope: Scope, rel: string, bytes: Uint8Array): Promise<{ path: string; url?: string; dup: boolean; sha: string }> {
  await ensure(scope);
  const sha = sha256(bytes);
  const idx = await readIndex();
  const known = idx[sha];
  if (known && known.scope === scope) {
    try { await fs.access(abs(scope, known.path)); return { path: known.path, url: scope === "public" ? publicUrl(known.path) : undefined, dup: true, sha }; } catch { /* gone: write again */ }
  }
  let p = clean(rel);
  if (!p) throw new Error("path");
  const ext = path.posix.extname(p);
  const stem = p.slice(0, p.length - ext.length);
  for (let n = 2; ; n++) {
    try { await fs.access(abs(scope, p)); p = `${stem}-${n}${ext}`; } catch { break; }
    if (n > 500) throw new Error("names");
  }
  const full = abs(scope, p);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, bytes);
  idx[sha] = { scope, path: p };
  await saveIndex(idx);
  return { path: p, url: scope === "public" ? publicUrl(p) : undefined, dup: false, sha };
}

export async function read(scope: Scope, rel: string) {
  return new Uint8Array(await fs.readFile(abs(scope, rel)));
}

export async function remove(scope: Scope, rel: string) {
  const full = abs(scope, rel);
  if (full === ROOTS[scope]) throw new Error("root");
  await fs.rm(full, { recursive: true, force: true });
  const idx = await readIndex();
  for (const [k, v] of Object.entries(idx)) if (v.scope === scope && (v.path === clean(rel) || v.path.startsWith(`${clean(rel)}/`))) delete idx[k];
  await saveIndex(idx);
}

export async function move(scope: Scope, from: string, to: string) {
  const a = abs(scope, from), b = abs(scope, to);
  await fs.mkdir(path.dirname(b), { recursive: true });
  await fs.rename(a, b);
  const idx = await readIndex();
  const f = clean(from), t = clean(to);
  for (const v of Object.values(idx)) if (v.scope === scope && (v.path === f || v.path.startsWith(`${f}/`))) v.path = t + v.path.slice(f.length);
  await saveIndex(idx);
  return t;
}

export async function mkdir(scope: Scope, rel: string) {
  await ensure(scope);
  await fs.mkdir(abs(scope, rel), { recursive: true });
}

/** Has this content already been stored? (sha256 → path) */
export async function findHash(sha: string): Promise<{ scope: Scope; path: string } | null> {
  return (await readIndex())[sha] ?? null;
}

/** Every file under a folder (relative paths), at most 20 000. */
export async function walk(scope: Scope, rel = ""): Promise<string[]> {
  const out: string[] = [];
  const go = async (r: string) => {
    let items: import("node:fs").Dirent[] = [];
    try { items = await fs.readdir(abs(scope, r), { withFileTypes: true }); } catch { return; }
    for (const d of items) {
      if (d.name.startsWith(".") || out.length >= 20000) continue;
      const p = r ? `${r}/${d.name}` : d.name;
      if (d.isDirectory()) await go(p); else out.push(p);
    }
  };
  await go(clean(rel));
  return out;
}

/** Replaces a file in place (same name), e.g. a lighter version of a picture. Only if it already exists. */
export async function overwrite(scope: Scope, rel: string, bytes: Uint8Array) {
  const full = abs(scope, rel);
  await fs.access(full);
  await fs.writeFile(full, bytes);
  const idx = await readIndex();
  for (const [k, v] of Object.entries(idx)) if (v.scope === scope && v.path === clean(rel)) delete idx[k];
  idx[sha256(bytes)] = { scope, path: clean(rel) };
  await saveIndex(idx);
}
