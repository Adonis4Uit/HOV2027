import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { can } from "@/lib/admin-i18n";
import { roleOf } from "@/lib/team";
import { type Change, compare, FILE_KINDS, type FileKind, MIME, readFile, unzip, writeFile } from "@/lib/brain-files";
import { normalizeRules } from "@/lib/brain-rules";
import { brainFix } from "@/lib/brain/fix";
import { signNames } from "@/lib/i18n-helpers";
import { LIB_GROUPS, type LibHit, type LibPatch, libSheets } from "@/lib/library";
import { getSession } from "@/lib/supabase/server";
import type { Lang } from "@/lib/tarot";
import { banned, brainRules, gaps, labCells, labPatches, repeats, trace } from "@/lib/workshop";

/** Admin › Astro › Studio of the readings (N88: E1–E5, E17, E18, E27). Only for who may edit the readings; the documents and the backups live in the private bucket «house-docs». */
export const dynamic = "force-dynamic";
export const maxDuration = 120;
const LANGS: Lang[] = ["pl", "en", "it"], lg = (v: unknown): Lang => (LANGS.includes(v as Lang) ? (v as Lang) : "en"), no = (error: string, status = 400) => NextResponse.json({ ok: false, error }, { status });
type Sb = Awaited<ReturnType<typeof getSession>>["supabase"];
const enter = async () => { const { supabase, user, profile } = await getSession(); return user && can(roleOf(profile), "oracle") ? supabase : null; };
const load = async (sb: Sb, L: Lang) => { const [{ signs }, patches] = await Promise.all([signNames(), labPatches(sb)]), all = libSheets(L, signs); return { all, patches, cells: labCells(all, patches) }; };
const DIR = "brain/backups", box = (sb: Sb) => sb.storage.from("house-docs"), same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** A copy of every corrected text of the library, as it is now. */
async function backup(sb: Sb, patches: Record<string, LibPatch>, ids: Set<string>, why: string) {
  const mine = Object.fromEntries(Object.entries(patches).filter(([k]) => ids.has(k))), body = JSON.stringify({ made: new Date().toISOString(), why, patches: mine }), name = `${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}_${why.replace(/[^a-z]/g, "").slice(0, 12) || "hand"}_${Object.keys(mine).length}.json`;
  const { error } = await box(sb).upload(`${DIR}/${name}`, new Blob([body], { type: "application/json" }), { contentType: "application/json", upsert: true });
  if (error) throw new Error(error.message);
  const { data } = await box(sb).list(DIR, { limit: 200, sortBy: { column: "name", order: "desc" } });
  const old = (data ?? []).slice(60).map((f) => `${DIR}/${f.name}`); if (old.length) await box(sb).remove(old);
  return name;
}
async function write(sb: Sb, next: Map<string, LibPatch>) {
  const put = [...next].filter(([, v]) => Object.keys(v).length).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() })), del = [...next].filter(([, v]) => !Object.keys(v).length).map(([k]) => k);
  for (let i = 0; i < put.length; i += 100) { const { error } = await sb.from("site_content").upsert(put.slice(i, i + 100) as never); if (error) throw new Error(error.message); }
  for (let i = 0; i < del.length; i += 100) { const { error } = await sb.from("site_content").delete().in("key", del.slice(i, i + 100)); if (error) throw new Error(error.message); }
  await brainFix(true); revalidatePath("/", "layout");
  return put.length + del.length;
}

/** The texts as a file: ?f=xlsx|csv|docx|md|txt|json&g=<group,group>&l=pl,it&only=1&ui=it. */
export async function GET(req: Request) {
  const sb = await enter(); if (!sb) return no("forbidden", 403);
  const q = new URL(req.url).searchParams, L = lg(q.get("ui"));
  if (q.get("backup")) { const { data, error } = await box(sb).download(`${DIR}/${q.get("backup")!.replace(/[^\w.-]/g, "")}`); return error || !data ? no("file", 404) : new Response(data, { headers: { "Content-Type": "application/json", "Content-Disposition": `attachment; filename="${q.get("backup")!.replace(/[^\w.-]/g, "")}"` } }); }
  const f = q.get("f") as FileKind; if (!FILE_KINDS.includes(f)) return no("kind");
  const { cells } = await load(sb, L), g = (q.get("g") ?? "").split(",").filter(Boolean), langs = LANGS.filter((x) => (q.get("l") ?? LANGS.join()).split(",").includes(x));
  const names = JSON.parse(q.get("names") ?? "{}") as Record<string, string>, some = cells.filter((c) => (!g.length || g.includes(c.group)) && (q.get("only") !== "1" || LANGS.some((x) => c.now[x] !== c.base[x])));
  const bytes = writeFile(f, some, langs.length ? langs : LANGS, names, L);
  return new Response(bytes as BodyInit, { headers: { "Content-Type": MIME[f], "Content-Disposition": `attachment; filename="house-of-venus-${g.length === 1 ? g[0] : "texts"}-${new Date().toISOString().slice(0, 10)}.${f}"`, "Cache-Control": "no-store", "X-Texts": String(some.length) } });
}

export async function POST(req: Request) {
  const sb = await enter(); if (!sb) return no("forbidden", 403);
  try {
    if ((req.headers.get("content-type") ?? "").includes("multipart")) {
      const form = await req.formData(), file = form.get("file"); if (!(file instanceof File)) return no("file"); if (file.size > 12_000_000) return no("big");
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (form.get("op") === "text") { const z = unzip(bytes), x = new TextDecoder().decode(z.get("word/document.xml") ?? new Uint8Array()); return NextResponse.json({ ok: true, text: [...x.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((p) => [...p[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map((m) => m[1]).join("").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")).join("\n") }); }
      const { cells } = await load(sb, lg(form.get("ui"))), read = readFile(file.name, bytes);
      return read.size ? NextResponse.json({ ok: true, ...compare(cells, read), read: read.size }) : no("empty");
    }
    const b = (await req.json()) as Record<string, unknown>, L = lg(b.ui), g = lg(b.lang), op = String(b.op ?? "");
    if (op === "rules") { const v = normalizeRules(b.value), { error } = await sb.from("site_settings").upsert({ key: "brain_rules", value: v as never }); return error ? no(error.message) : NextResponse.json({ ok: true, value: v }); }
    const { all, patches, cells } = await load(sb, L), ids = new Set(all.map((s) => s.id));
    const hit = (id: string, k: string): LibHit | null => { const sheet = all.find((s) => s.id === id); return sheet ? { sheet, patch: patches[id] ?? {}, changed: 0, in: [k] } : null; };
    if (op === "trace") return NextResponse.json({ ok: true, hits: trace(String(b.text ?? "").slice(0, 4000), g, cells).map((h) => ({ ...h, hit: hit(h.id, h.k) })) });
    if (op === "sheet") { const h = hit(String(b.id), String(b.k)); return h ? NextResponse.json({ ok: true, hit: h, group: h.sheet.group }) : no("sheet"); }
    if (op === "check") { const r = await brainRules(sb); return NextResponse.json({ ok: true, texts: cells.length, sheets: all.length, gaps: gaps(cells).slice(0, 600), banned: banned(cells, r).slice(0, 300), rules: r }); }
    if (op === "repeats") return NextResponse.json({ ok: true, list: await repeats(g, { number: String((b.names as Record<string, string>)?.number ?? "Numbers"), matrix: String((b.names as Record<string, string>)?.matrix ?? "Matrix") }, 16) });
    if (op === "backups") { const { data, error } = await box(sb).list(DIR, { limit: 100, sortBy: { column: "name", order: "desc" } }); return error ? no(error.message) : NextResponse.json({ ok: true, list: (data ?? []).filter((f) => f.name.endsWith(".json")).map((f) => ({ name: f.name, size: Number((f.metadata as { size?: number } | null)?.size ?? 0) })) }); }
    if (op === "backup") return NextResponse.json({ ok: true, name: await backup(sb, patches, ids, "hand") });
    if (op === "drop") { const { error } = await box(sb).remove([`${DIR}/${String(b.name).replace(/[^\w.-]/g, "")}`]); return error ? no(error.message) : NextResponse.json({ ok: true }); }
    if (op === "apply") {
      const list = (Array.isArray(b.changes) ? b.changes : []) as Change[], next = new Map<string, LibPatch>(), base = new Map(cells.map((c) => [`${c.id}|${c.k}`, c.base]));
      for (const c of list.slice(0, 20_000)) {
        const key = String(c.key), o = base.get(key), at = key.indexOf("|"), id = key.slice(0, at), k = key.slice(at + 1); if (!o || !LANGS.includes(c.lang)) continue;
        const p = next.get(id) ?? structuredClone(patches[id] ?? {}), f = { ...((p[k] as Partial<Record<Lang, string>> | undefined) ?? {}) }, to = String(c.to ?? "").trim().slice(0, 3000);
        if (!to || to === o[c.lang]) delete f[c.lang]; else f[c.lang] = to;
        if (Object.keys(f).length) p[k] = f; else delete p[k];
        next.set(id, p);
      }
      if (!next.size) return no("nothing");
      const copy = await backup(sb, patches, ids, String(b.why ?? "file")); return NextResponse.json({ ok: true, sheets: await write(sb, next), copy });
    }
    if (op === "restore") {
      const { data, error } = await box(sb).download(`${DIR}/${String(b.name).replace(/[^\w.-]/g, "")}`); if (error || !data) return no("file", 404);
      const then = (JSON.parse(await data.text()) as { patches?: Record<string, LibPatch> }).patches ?? {}, next = new Map<string, LibPatch>();
      // Only the texts go back: a picture, a name or key words changed since then stay.
      for (const s of all) { const now = patches[s.id] ?? {}, p: LibPatch = { ...now }; for (const f of s.fields) { const x = then[s.id]?.[f.k]; if (x) p[f.k] = x; else delete p[f.k]; } if (!same(p, now)) next.set(s.id, p); }
      if (!next.size) return no("nothing");
      const copy = await backup(sb, patches, ids, "restore"); return NextResponse.json({ ok: true, sheets: await write(sb, next), copy });
    }
    if (op === "five") {
      // E18: the texts most in need, with two good sisters as an example of voice and length.
      const n = Math.min(10, Math.max(1, Number(b.n) || 5)), skip = new Set((Array.isArray(b.skip) ? b.skip : []).map(String)), seen = new Set<string>(), out: unknown[] = [];
      const len = (x: string) => x.length, need = gaps(cells).filter((x) => LIB_GROUPS.includes(x.group));
      const rows = [...need.map((x) => ({ key: `${x.id}|${x.k}`, why: x.kind as string })), ...cells.filter((c) => len(c.now.en) > 40).sort((a, z) => len(a.now.en) - len(z.now.en)).map((c) => ({ key: `${c.id}|${c.k}`, why: "richer" }))];
      const by = new Map(cells.map((c) => [`${c.id}|${c.k}`, c]));
      for (const r of rows) { if (seen.has(r.key) || skip.has(r.key)) continue; const c = by.get(r.key)!; seen.add(r.key); const like = cells.filter((x) => x.group === c.group && x.k.replace(/\d+/g, "#") === c.k.replace(/\d+/g, "#") && x.id !== c.id && len(x.now.en) > 60).slice(0, 40).sort(() => Math.random() - 0.5).slice(0, 2); out.push({ key: r.key, why: r.why, group: c.group, sheet: c.sheet, label: c.label, now: c.now, like: like.map((x) => ({ sheet: x.sheet, text: x.now })) }); if (out.length >= n) break; }
      return NextResponse.json({ ok: true, list: out, rules: await brainRules(sb) });
    }
    return no("op");
  } catch (e) { return no(e instanceof Error ? e.message.slice(0, 200) : "error", 500); }
}
