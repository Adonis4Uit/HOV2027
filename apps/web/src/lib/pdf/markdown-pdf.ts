/**
 * The house PDF engine: Markdown (the same small subset as lib/markdown) → an A4 PDF in the House of Venus
 * style (Bodoni Moda titles, Inter Tight text, gold rules, page numbers). Runs on the server and in the browser.
 * Used by the legal documents and ready for AI reports, admin exports and any downloadable document:
 *   const bytes = await markdownPdf({ title, kicker, body, lang });
 */
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFString, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { PDF_FONTS } from "../pdf-fonts";

export type PdfOptions = {
  /** Black and white: gold rules and links in grey (Admin › Legal › PDF colour). */
  mono?: boolean;
  title: string;
  kicker?: string;
  /** Under the title, e.g. «Last updated: …». */
  subtitle?: string;
  body: string;
  lang?: string;
  /** Small text at the bottom of every page (e.g. company and site). */
  footer?: string;
  author?: string;
  /** Page colours: light (paper, default) or ink (dark). */
  theme?: "paper" | "ink";
};

type Face = { L: PDFFont; X: PDFFont; cs: Set<number> };
const b64 = (s: string) => (typeof Buffer !== "undefined" ? Uint8Array.from(Buffer.from(s, "base64")) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

const A4 = { w: 595.28, h: 841.89 };
const M = { x: 62, top: 70, bottom: 64 };
const GOLD = rgb(0.788, 0.643, 0.416);

type Run = { t: string; bold?: boolean; link?: string };

/** Inline: **bold**, *italic* (kept plain), [label](url). */
function inline(text: string): Run[] {
  const out: Run[] = [];
  const re = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: text.slice(last, m.index) });
    if (m[2]) out.push({ t: m[2], bold: true });
    else if (m[3]) out.push({ t: m[3] });
    else if (m[4] && m[5]) out.push({ t: m[4], link: m[5] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last) });
  return out;
}

export async function markdownPdf(o: PdfOptions): Promise<Uint8Array> {
  // Black and white (Admin › Legal › PDF colour): the gold rules and links become grey.
  const ACC = o.mono ? rgb(0.35, 0.35, 0.35) : GOLD;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const face = async (l: string, x: string): Promise<Face> => {
    const L = await doc.embedFont(b64(l), { subset: true });
    const X = await doc.embedFont(b64(x), { subset: true });
    return { L, X, cs: new Set(L.getCharacterSet()) };
  };
  const sans = await face(PDF_FONTS.sansL, PDF_FONTS.sansX);
  const bold = await face(PDF_FONTS.boldL, PDF_FONTS.boldX);
  const disp = await face(PDF_FONTS.dispL, PDF_FONTS.dispX);
  const dark = o.theme === "ink";
  const INK = dark ? rgb(0.93, 0.9, 0.85) : rgb(0.09, 0.08, 0.1);
  const MUTED = dark ? rgb(0.68, 0.64, 0.6) : rgb(0.42, 0.4, 0.42);
  const BG = dark ? rgb(0.047, 0.043, 0.051) : rgb(0.985, 0.976, 0.96);
  const site = o.footer ?? "House of Venus";

  doc.setTitle(o.title);
  doc.setAuthor(o.author ?? "House of Venus");
  doc.setCreator("House of Venus");
  doc.setProducer("House of Venus PDF");
  doc.setLanguage(o.lang ?? "pl");
  doc.setCreationDate(new Date());

  // Characters the fonts do not have (emoji, rare symbols) are replaced, never dropped silently.
  const clean = (s: string) => s.replace(/[\u2010-\u2011]/g, "-").replace(/\u00a0/g, " ").replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, "");
  const pieces = (s: string, f: Face) => {
    const out: { t: string; font: PDFFont }[] = [];
    for (const ch of clean(s)) {
      const cp = ch.codePointAt(0)!;
      const font = f.cs.has(cp) ? f.L : f.X;
      const last = out[out.length - 1];
      if (last && last.font === font) last.t += ch;
      else out.push({ t: ch, font });
    }
    return out;
  };
  const width = (s: string, f: Face, size: number) => pieces(s, f).reduce((a, p) => {
    try { return a + p.font.widthOfTextAtSize(p.t, size); } catch { return a + size * 0.5 * p.t.length; }
  }, 0);
  const draw = (pg: PDFPage, s: string, x: number, y: number, f: Face, size: number, color = INK) => {
    let cx = x;
    for (const p of pieces(s, f)) {
      try { pg.drawText(p.t, { x: cx, y, size, font: p.font, color }); cx += p.font.widthOfTextAtSize(p.t, size); }
      catch { cx += size * 0.5 * p.t.length; }
    }
    return cx;
  };

  const pages: PDFPage[] = [];
  let page!: PDFPage;
  let y = 0;
  const newPage = () => {
    page = doc.addPage([A4.w, A4.h]);
    page.drawRectangle({ x: 0, y: 0, width: A4.w, height: A4.h, color: BG });
    pages.push(page);
    y = A4.h - M.top;
  };
  const need = (h: number) => { if (y - h < M.bottom) newPage(); };
  const W = A4.w - M.x * 2;

  /** Wrap mixed runs into lines and draw them; returns nothing, moves y. */
  const para = (runs: Run[], o2: { size: number; lead: number; face?: Face; indent?: number; color?: ReturnType<typeof rgb>; first?: string }) => {
    const size = o2.size;
    const x0 = M.x + (o2.indent ?? 0);
    const maxW = W - (o2.indent ?? 0);
    type Word = { t: string; f: Face; link?: string; space: boolean };
    const words: Word[] = [];
    for (const r of runs) {
      const f = r.bold ? bold : o2.face ?? sans;
      const parts = r.t.split(/(\s+)/);
      for (const p of parts) {
        if (!p) continue;
        if (/^\s+$/.test(p)) { if (words.length) words[words.length - 1]!.space = true; continue; }
        words.push({ t: p, f, link: r.link, space: false });
      }
    }
    const lines: Word[][] = [];
    let cur: Word[] = [];
    let w = 0;
    const sp = width(" ", sans, size);
    for (const wd of words) {
      const ww = width(wd.t, wd.f, size);
      const add = (cur.length ? (cur[cur.length - 1]!.space ? sp : 0) : 0) + ww;
      if (cur.length && w + add > maxW) { lines.push(cur); cur = []; w = 0; }
      if (!cur.length && ww > maxW) {
        // A very long word (an address): cut it.
        let s = wd.t;
        while (width(s, wd.f, size) > maxW && s.length > 1) {
          let n = s.length;
          while (n > 1 && width(s.slice(0, n), wd.f, size) > maxW) n--;
          lines.push([{ ...wd, t: s.slice(0, n), space: false }]);
          s = s.slice(n);
        }
        cur = [{ ...wd, t: s }]; w = width(s, wd.f, size);
        continue;
      }
      w += cur.length ? add : ww;
      cur.push(wd);
    }
    if (cur.length) lines.push(cur);
    lines.forEach((ln, i) => {
      need(o2.lead);
      y -= o2.lead;
      if (i === 0 && o2.first) draw(page, o2.first, x0 - 12, y, sans, size, ACC);
      let x = x0;
      ln.forEach((wd, j) => {
        const start = x;
        x = draw(page, wd.t, x, y, wd.f, size, wd.link ? GOLD : o2.color ?? INK);
        if (wd.link && /^https?:\/\//.test(wd.link)) {
          const annot = doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [start, y - 2, x, y + size], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(wd.link) } });
          page.node.addAnnot(doc.context.register(annot));
        }
        if (wd.space && j < ln.length - 1) x += sp;
      });
    });
  };

  newPage();
  // Title block.
  if (o.kicker) { y -= 10; draw(page, o.kicker.toUpperCase(), M.x, y, sans, 8, ACC); }
  y -= 8;
  para([{ t: o.title }], { size: 30, lead: 34, face: disp });
  if (o.subtitle) { y -= 4; para([{ t: o.subtitle }], { size: 8.5, lead: 14, color: MUTED }); }
  y -= 12;
  page.drawLine({ start: { x: M.x, y }, end: { x: M.x + 46, y }, thickness: 1, color: ACC });
  y -= 10;

  const blocks = o.body.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  for (const b of blocks) {
    const lines = b.split("\n").map((l) => l.trim());
    if (b === "---") { need(24); y -= 16; page.drawLine({ start: { x: A4.w / 2 - 24, y }, end: { x: A4.w / 2 + 24, y }, thickness: 0.8, color: ACC }); y -= 8; continue; }
    if (/^!\[/.test(b)) continue; // images are left out of the PDF
    if (b.startsWith("### ")) { need(40); y -= 10; para(inline(b.slice(4)), { size: 12.5, lead: 17, face: bold }); y -= 2; continue; }
    if (b.startsWith("## ")) { need(56); y -= 16; para(inline(b.slice(3)), { size: 17, lead: 22, face: disp }); y -= 4; continue; }
    if (b.startsWith("^ ")) { y -= 4; para(inline(b.slice(2)), { size: 13, lead: 19, face: disp }); y -= 6; continue; }
    if (b.startsWith("> ")) {
      const top = y;
      para(inline(b.replace(/^> ?/gm, "")), { size: 11.5, lead: 17, face: disp, indent: 16 });
      if (top > y) page.drawLine({ start: { x: M.x + 2, y: Math.min(top - 4, A4.h - M.top) }, end: { x: M.x + 2, y: y - 4 }, thickness: 1.2, color: ACC });
      y -= 6; continue;
    }
    if (lines.every((l) => /^[-*] /.test(l))) {
      for (const l of lines) para(inline(l.slice(2)), { size: 10, lead: 15, indent: 14, first: "•" });
      y -= 6; continue;
    }
    if (lines.every((l) => /^\d+[.)] /.test(l))) {
      for (const l of lines) { const n = /^(\d+)/.exec(l)![1]!; para(inline(l.replace(/^\d+[.)] /, "")), { size: 10, lead: 15, indent: 16, first: `${n}.` }); }
      y -= 6; continue;
    }
    // A paragraph; single line breaks are kept.
    for (const l of lines) para(inline(l), { size: 10, lead: 15 });
    y -= 7;
  }

  // Header line and page numbers on every page.
  const n = pages.length;
  pages.forEach((pg, i) => {
    pg.drawLine({ start: { x: M.x, y: A4.h - 40 }, end: { x: A4.w - M.x, y: A4.h - 40 }, thickness: 0.4, color: ACC });
    draw(pg, "HOUSE OF VENUS", M.x, A4.h - 34, sans, 7, MUTED);
    const t = o.title.length > 60 ? o.title.slice(0, 58) + "…" : o.title;
    draw(pg, t, A4.w - M.x - width(t, sans, 7), A4.h - 34, sans, 7, MUTED);
    pg.drawLine({ start: { x: M.x, y: 42 }, end: { x: A4.w - M.x, y: 42 }, thickness: 0.4, color: ACC });
    const f = site.length > 90 ? site.slice(0, 88) + "…" : site;
    draw(pg, f, M.x, 30, sans, 7, MUTED);
    const num = `${i + 1} / ${n}`;
    draw(pg, num, A4.w - M.x - width(num, sans, 7), 30, sans, 7, MUTED);
  });
  return doc.save();
}
