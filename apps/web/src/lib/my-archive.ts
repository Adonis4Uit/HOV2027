"use client";
/** H43 (N102): everything written for a member in one folder (ZIP): reports, readings, certificates and her own notes, each one a PDF. Made in her browser: nothing is prepared or kept on the server. */
import type { Found } from "@/lib/my-found";
import { type PieceI18n, pieceText } from "@/lib/piece-i18n";
import { supabaseBrowser } from "@/lib/supabase/client";

export type ArchivePart = "reports" | "readings" | "certs" | "notes";
export const ARCHIVE_PARTS: ArchivePart[] = ["reports", "readings", "certs", "notes"];
export type ArchiveTexts = { folder: Record<ArchivePart, string>; kicker: string; reading: (kind: string) => string; cert: string; certLines: { date: string; fabric: string; era: string; origin: string; condition: string; measures: string; link: string }; notes: string; kind: (k: Found["k"]) => string; cards: (x: Found) => string; site: string };
type Doc = { part: ArchivePart; name: string; title: string; at: string; lang: string; body: () => Promise<string> | string };
type Any = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : ""), any = (t: string) => supabaseBrowser().from(t as never) as unknown as ReturnType<ReturnType<typeof supabaseBrowser>["from"]>;
const clean = (x: string) => x.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
/** Marks written for the pages (pictures, dividers of the reports) that a plain PDF does not need. */
const plain = (b: string) => b.replace(/^@(img|c) .*\n?/gm, "").replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

/** What there is, without the texts: for the counters. */
export async function archiveList(uid: string, locale: string, found: Found[], t: ArchiveTexts): Promise<Doc[]> {
  const rows = (r: { data: unknown }) => (r.data as Any[] | null) ?? [], one = async (table: string, id: string) => s(((await any(table).select("body").eq("id", id).maybeSingle()).data as Any | null)?.body);
  const [rep, rea, deep, ord] = await Promise.all([
    any("gen_orders").select("id, number, title, product, lang, created_at").eq("user_id", uid).eq("status", "ready").order("created_at", { ascending: false }).limit(300),
    any("readings").select("id, number, kind, subject, body, created_at").eq("user_id", uid).eq("status", "paid").not("body", "is", null).order("created_at", { ascending: false }).limit(300),
    any("app_deep_readings").select("id, title, subject, lang, created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(300),
    any("orders").select("number, created_at, status, order_items(id, slug, title, products(title, i18n, fabric, era, origin, condition, measurements))").eq("user_id", uid).in("status", ["paid", "shipped", "delivered"]).order("created_at", { ascending: false }).limit(300),
  ]);
  const day = (x: string) => x.slice(0, 10), nice = (x: string) => new Date(x).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }), lang = (x: Any) => (["pl", "en", "it"].includes(s(x.lang)) ? s(x.lang) : locale);
  const notes = found.filter((x) => x.text && !["report", "deep"].includes(x.k));
  return [
    ...rows(rep).map((x): Doc => ({ part: "reports", name: `${day(s(x.created_at))}-${clean(s(x.title) || s(x.product))}`, title: s(x.title) || s(x.product), at: s(x.created_at), lang: lang(x), body: () => one("gen_orders", s(x.id)) })),
    ...rows(deep).map((x): Doc => ({ part: "readings", name: `${day(s(x.created_at))}-${clean(s(x.title) || s(x.subject))}`, title: s(x.title) || s(x.subject), at: s(x.created_at), lang: lang(x), body: () => one("app_deep_readings", s(x.id)) })),
    ...rows(rea).filter((x) => s(x.body)).map((x): Doc => ({ part: "readings", name: `${day(s(x.created_at))}-${clean(t.reading(s(x.kind)))}-${s(x.number)}`, title: t.reading(s(x.kind)), at: s(x.created_at), lang: lang((x.subject ?? {}) as Any), body: () => s(x.body) })),
    ...rows(ord).flatMap((o) => ((o.order_items as Any[] | null) ?? []).map((i): Doc => {
      const p = (i.products as Any | null) ?? {}, tx = (k: "title" | "fabric" | "origin" | "condition" | "measurements") => (s(p[k]) ? pieceText(k, s(p[k]), p.i18n as PieceI18n | null, locale as "it") : ""), title = tx("title") || s(i.title), L = t.certLines;
      return { part: "certs", name: `${day(s(o.created_at))}-${clean(title)}`, title, at: s(o.created_at), lang: locale, body: () => [`## ${t.cert}`, ([[L.date, nice(s(o.created_at))], [L.fabric, tx("fabric")], [L.era, s(p.era)], [L.origin, tx("origin")], [L.condition, tx("condition")], [L.measures, tx("measurements")]] as [string, string][]).filter((x) => x[1]).map(([k, v]) => `- **${k}:** ${v}`).join("\n"), `${L.link}\n\n${t.site}/${locale}/certificate/${s(i.id)}`].join("\n\n") };
    })),
    ...(notes.length ? [{ part: "notes" as const, name: clean(t.notes), title: t.notes, at: notes[0]!.at, lang: locale, body: () => notes.map((x) => `### ${x.title || t.cards(x) || t.kind(x.k)}\n\n*${[t.kind(x.k), nice(x.at)].join(", ")}*\n\n${(x.text ?? "").replace(/^([#>@-])/gm, "\u200b$1")}`).join("\n\n") }] : []),
  ];
}
/** One PDF after the other, then the folder. `step` says how many are ready. Returns how many texts could not be made. */
export async function archiveZip(docs: Doc[], t: ArchiveTexts, locale: string, step: (n: number) => void, stop: () => boolean): Promise<{ zip: Blob; bad: number } | null> {
  const [{ markdownPdf }, { zip }] = await Promise.all([import("@/lib/pdf/markdown-pdf"), import("@/lib/files/zip")]), files: { name: string; data: Uint8Array; date?: Date }[] = [];
  let bad = 0;
  for (const [i, d] of docs.entries()) {
    if (stop()) return null;
    try {
      const body = plain(await d.body()); if (!body) throw new Error("empty");
      files.push({ name: `House of Venus/${t.folder[d.part]}/${d.name}.pdf`, date: new Date(d.at), data: await markdownPdf({ title: d.title, kicker: t.kicker, subtitle: new Date(d.at).toLocaleDateString(d.lang, { day: "numeric", month: "long", year: "numeric" }), body, lang: d.lang, footer: "House of Venus · houseofvenus.pl" }) });
    } catch { bad += 1; }
    step(i + 1);
    // The page keeps answering while the papers are made.
    await new Promise((r) => setTimeout(r, 0));
  }
  void locale;
  return files.length ? { zip: new Blob([zip(files) as BlobPart], { type: "application/zip" }), bad } : { zip: new Blob([]), bad };
}
