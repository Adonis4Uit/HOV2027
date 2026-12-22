/**
 * The house PDF engine: Markdown (the same small subset as lib/markdown) → an A4 PDF in the House of Venus
 * style (Bodoni Moda titles, Inter Tight text, gold rules, page numbers). Runs on the server and in the browser.
 * Used by the legal documents and ready for AI reports, admin exports and any downloadable document:
 *   const bytes = await markdownPdf({ title, kicker, body, lang });
 */
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, PDFString, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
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
  /**
   * A report cover on page 1: the banner picture with HOUSE OF VENUS on it, a small astral strip, then the facts of the
   * person (label → value) and up to 4 pictures (cards) with a caption. Pictures are JPEG or PNG bytes.
   */
  hero?: { banner?: Uint8Array | null; facts?: [string, string][]; cards?: { img: Uint8Array; label: string }[] };
  /** Page layout of a report (Admin › Reports › editor): banner height, card width, title size, small pictures. */
  layout?: { bannerH?: number; cardW?: number; titleSize?: number; imageMaxH?: number;
    /** Page breaks: «linear» (default) lets the text run on, a title is never left alone at the bottom; «smart» keeps a title with its text and moves a whole section that fits on one page to a new
     *  page; «section» starts every «## » title on a new page; «classic» = the old flow (a title needs only a little room). */
    flow?: "linear" | "smart" | "section" | "classic";
    /** Height of the picture strips (banner) in the text, in points. */
    stripH?: number; };
  /** Title of the index («Contents»): shown before the text when it has at least four «## » parts, with page numbers; a tap goes there. */
  toc?: string;
  /** Under the title, on its own line in a different face (the name in «Love report · Anna»). */
  titleName?: string;
  /** Pictures of the body: «![caption](url)» lines are drawn when their bytes are here (JPEG or PNG). */
  images?: Record<string, Uint8Array>;
  /** A closing band at the end: the banner (if any) with «House of Venus» and the astral strip. */
  closing?: { banner?: Uint8Array | null };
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

/** Line height and size of the text, height of the closing band. The first is the normal look. */
type Fit = { lead: number; size: number; band: number };
const FITS: Fit[] = [[15, 10, 84], [15, 10, 56], [14.7, 10, 56], [15.3, 10, 84], [14.4, 10, 56], [15.6, 10, 84], [14.1, 9.9, 56], [15.9, 10, 84], [13.8, 9.8, 56], [16.2, 10.1, 84], [13.5, 9.7, 56], [16.5, 10.2, 84], [16.9, 10.3, 84], [17.3, 10.4, 84]].map(([lead, size, band]) => ({ lead: lead!, size: size!, band: band! }));
/** Fewest lines of text on the last page (the owner's rule of 22/12: never a last page with only the closing band). */
const LAST_LINES = 20;

/**
 * The PDF. The text is laid out with the normal line height; when the last page comes out nearly empty, it is laid out again
 * a little tighter or a little wider, until the last page has at least LAST_LINES lines (or disappears).
 */
export async function markdownPdf(o: PdfOptions): Promise<Uint8Array> {
  let best: Awaited<ReturnType<typeof layOut>> | null = null;
  for (const f of FITS) {
    const r = await layOut(o, f);
    if (!best || r.last > best.last) best = r;
    if (r.pages === 1 || r.last >= LAST_LINES) { best = r; break; }
  }
  return best!.doc.save();
}

async function layOut(o: PdfOptions, fit: Fit): Promise<{ doc: PDFDocument; pages: number; last: number }> {
  const LD = fit.lead, SZ = fit.size, GROW = 1 + (LD - 15) * 0.06;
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
  /** Lines of text written on the page we are on. */
  let onPage: PDFPage | null = null, count = 0;
  const wrote = (n = 1) => { if (onPage !== page) { onPage = page; count = 0; } count += n; };
  const W = A4.w - M.x * 2;
  /** A small picture on the right with the text running beside it, until y passes its bottom (on the same page). */
  let float: { page: PDFPage; bottom: number; w: number } | null = null;
  const besideFloat = (lineTop: number) => !!float && float.page === page && lineTop > float.bottom;
  /** Below the floating picture before a block that needs the whole width. */
  const clearFloat = () => { if (float && float.page === page && y > float.bottom) y = float.bottom - 6; float = null; };

  /** Wrap mixed runs into lines and draw them; returns nothing, moves y. */
  const para = (runs: Run[], o2: { size: number; lead: number; face?: Face; indent?: number; color?: ReturnType<typeof rgb>; first?: string; dry?: boolean }): number => {
    const size = o2.size;
    const x0 = M.x + (o2.indent ?? 0);
    const fullW = W - (o2.indent ?? 0);
    // Beside a floating picture the lines are shorter (predicted from where each line will be drawn).
    const maxOf = (i: number) => (!o2.dry && besideFloat(y - i * o2.lead) ? fullW - float!.w - 16 : fullW);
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
      let maxW = maxOf(lines.length);
      if (cur.length && w + add > maxW) { lines.push(cur); cur = []; w = 0; maxW = maxOf(lines.length); }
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
    if (o2.dry) return lines.length * o2.lead;
    lines.forEach((ln, i) => {
      need(o2.lead);
      y -= o2.lead;
      wrote();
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
    return lines.length * o2.lead;
  };

  const embed = async (b: Uint8Array) => {
    try { return b[0] === 0x89 ? await doc.embedPng(b) : await doc.embedJpg(b); } catch { return null; }
  };
  /** An image that covers the box x, y, w, h and is cut to it (real clipping: nothing around is covered). */
  const cover = (pg: PDFPage, im: PDFImage, x: number, y0: number, w: number, h: number) => {
    const r = Math.max(w / im.width, h / im.height);
    const iw = im.width * r, ih = im.height * r;
    pg.pushOperators(pushGraphicsState(), rectangle(x, y0, w, h), clip(), endPath());
    pg.drawImage(im, { x: x - (iw - w) / 2, y: y0 - (ih - h) / 2, width: iw, height: ih });
    pg.pushOperators(popGraphicsState());
  };
  const star = (pg: PDFPage, x: number, y0: number, r: number, color = ACC) => pg.drawSvgPath(`M 0 ${-r} L ${r * 0.35} ${-r * 0.35} L ${r} 0 L ${r * 0.35} ${r * 0.35} L 0 ${r} L ${-r * 0.35} ${r * 0.35} L ${-r} 0 L ${-r * 0.35} ${-r * 0.35} Z`, { x, y: y0, color });
  /** The small astral strip: a gold rule with stars and a moon in the middle. */
  const strip = (pg: PDFPage, y0: number, x0 = M.x, x1 = A4.w - M.x) => {
    const mid = (x0 + x1) / 2;
    pg.drawLine({ start: { x: x0, y: y0 }, end: { x: mid - 16, y: y0 }, thickness: 0.6, color: ACC });
    pg.drawLine({ start: { x: mid + 16, y: y0 }, end: { x: x1, y: y0 }, thickness: 0.6, color: ACC });
    pg.drawCircle({ x: mid, y: y0, size: 6, borderColor: ACC, borderWidth: 0.8 });
    pg.drawCircle({ x: mid + 2.6, y: y0 + 1, size: 5, color: BG });
    for (const f of [0.12, 0.25, 0.38, 0.62, 0.75, 0.88]) star(pg, x0 + (x1 - x0) * f, y0, f === 0.25 || f === 0.75 ? 3.2 : 2);
  };

  newPage();
  const hero = o.hero;
  if (hero) {
    const top = A4.h;
    const H = Math.max(110, Math.min(220, o.layout?.bannerH ?? 150));
    const bn = hero.banner ? await embed(hero.banner) : null;
    if (bn) {
      cover(page, bn, 0, top - H, A4.w, H);
      page.drawRectangle({ x: 0, y: top - H, width: A4.w, height: H, color: rgb(0.05, 0.03, 0.07), opacity: 0.35 });
    } else {
      page.drawRectangle({ x: 0, y: top - H, width: A4.w, height: H, color: rgb(0.09, 0.06, 0.1) });
    }
    const CREAM = rgb(0.95, 0.91, 0.86);
    const a = "HOUSE OF";
    const b = "VENUS";
    // The name in the band follows its height.
    const mid = top - H / 2;
    const aw = width(a, sans, 9) + a.length * 3.2;
    let ax = (A4.w - aw) / 2;
    for (const ch of a) { draw(page, ch, ax, mid + 28, sans, 9, CREAM); ax += width(ch, sans, 9) + 3.2; }
    draw(page, b, (A4.w - width(b, disp, 42)) / 2, mid - 10, disp, 42, CREAM);
    page.drawLine({ start: { x: A4.w / 2 - 34, y: mid - 24 }, end: { x: A4.w / 2 + 34, y: mid - 24 }, thickness: 0.8, color: GOLD });
    star(page, A4.w / 2, mid - 24, 3, GOLD);
    if (o.kicker) { const k = o.kicker.toUpperCase(); draw(page, k, (A4.w - width(k, sans, 7.5)) / 2, mid - 42, sans, 7.5, rgb(0.9, 0.79, 0.55)); }
    strip(page, top - H - 12);
    y = top - H - 26;
  }
  // Title block.
  if (o.kicker && !hero) { y -= 10; draw(page, o.kicker.toUpperCase(), M.x, y, sans, 8, ACC); }
  y -= 6;
  const ts = Math.max(18, Math.min(34, o.layout?.titleSize ?? 24.5));
  para([{ t: o.title }], { size: ts, lead: ts * 1.15, face: disp });
  if (o.titleName) { y -= 2; para([{ t: o.titleName }], { size: ts * 0.6, lead: ts * 0.78, face: disp, color: ACC }); }
  if (o.subtitle) { y -= 4; para([{ t: o.subtitle }], { size: 8.5, lead: 14, color: MUTED }); }
  y -= 12;
  page.drawLine({ start: { x: M.x, y }, end: { x: M.x + 46, y }, thickness: 1, color: ACC });
  y -= 10;
  const blocks = o.body.replace(/\r\n/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  // The index: small, in two columns when it is long. Its height is known before the cards, so the text can begin on page 1.
  const heads = o.toc ? blocks.filter((b) => b.startsWith("## ")) : [];
  const withIndex = !!o.toc && heads.length >= 4;
  const ROW = 13, two = heads.length > 7, rowsN = two ? Math.ceil(heads.length / 2) : heads.length;
  const indexH = withIndex ? 14 + rowsN * ROW + 18 : 0;
  if (hero?.facts?.length) {
    // The person, in columns of label / value.
    const cols = hero.facts.length > 4 ? 3 : 2, gap = 12;
    const col = (W - 20 - gap * (cols - 1)) / cols;
    const rows = Math.ceil(hero.facts.length / cols);
    const RH = 21;
    need(rows * RH + 14);
    y -= 2;
    const y0 = y;
    page.drawRectangle({ x: M.x, y: y0 - rows * RH - 5, width: W, height: rows * RH + 6, borderColor: ACC, borderWidth: 0.5, color: dark ? rgb(0.08, 0.07, 0.09) : rgb(0.97, 0.95, 0.92) });
    hero.facts.forEach(([k, v], i) => {
      const cx = M.x + 10 + (i % cols) * (col + gap);
      const cy = y0 - 10 - Math.floor(i / cols) * RH;
      // Never out of its column: the words get smaller first, then they are cut.
      const fitted = (t: string, f: Face, size: number, min: number, c: ReturnType<typeof rgb>, yy: number) => {
        let z = size, x = t;
        while (z > min && width(x, f, z) > col) z -= 0.25;
        while (x.length > 2 && width(x, f, z) > col) x = x.replace(/…$/, "").slice(0, -1).trimEnd() + "…";
        draw(page, x, cx, yy, f, z, c);
      };
      fitted(k.toUpperCase(), sans, 5.8, 4.8, MUTED, cy);
      fitted(v, bold, 8.5, 6.8, INK, cy - 9.5);
    });
    y = y0 - rows * RH - 12;
  }
  if (hero?.cards?.length) {
    const cs = hero.cards.slice(0, 4);
    const gap = 12;
    // The cards take what is left after the index and the first lines of the text.
    const room = y - M.bottom - indexH - 40 - 100;
    const cw = Math.min(Math.max(44, Math.min(120, o.layout?.cardW ?? 56, room / 1.5)), (W - gap * (cs.length - 1)) / cs.length);
    const ch = cw * 1.5;
    need(ch + 26);
    y -= 3;
    const LG = Math.max(gap, 90 - cw); // room for the names under small cards
    const total = cs.length * cw + (cs.length - 1) * LG;
    let cx = M.x + (W - total) / 2;
    for (const c of cs) {
      const im = await embed(c.img);
      if (im) {
        cover(page, im, cx, y - ch, cw, ch);
        page.drawRectangle({ x: cx, y: y - ch, width: cw, height: ch, borderColor: ACC, borderWidth: 0.6 });
      }
      const lb = c.label.length > 26 ? c.label.slice(0, 25) + "…" : c.label;
      draw(page, lb, cx + (cw - width(lb, sans, 6.8)) / 2, y - ch - 10, sans, 6.8, MUTED);
      cx += cw + LG;
    }
    y -= ch + 18;
    if (!withIndex) { strip(page, y, M.x + W * 0.3, M.x + W * 0.7); y -= 6; }
  }

  const flow = o.layout?.flow ?? "linear";
  const ROOM = A4.h - M.top - M.bottom;
  /**
   * A picture (or a big number) on the left and its words on the right, always kept together. The lines of the block:
   * «@img address», «@n 7», «@k small gold label», «@t title», «@m quiet text», «@c #a1b2c3 #…» (colours), anything else = text.
   */
  const pics = new Map<string, PDFImage | null>();
  for (const m of o.body.matchAll(/^@img (\S+)$/gm)) if (!pics.has(m[1]!)) pics.set(m[1]!, o.images?.[m[1]!] ? await embed(o.images[m[1]!]!) : null);
  const side = (b: string, dry = false): number => {
    const ls = b.split("\n").map((l) => l.trim()).filter(Boolean);
    const im = pics.get(ls.find((l) => l.startsWith("@img "))?.slice(5) ?? "") ?? null, num = ls.find((l) => l.startsWith("@n "))?.slice(3);
    const lw = im ? 74 * GROW : num ? 46 : 0, lh = im ? Math.min(118 * GROW, (lw / im.width) * im.height) : num ? 34 : 0, indent = lw ? lw + 16 : 0;
    const put = (l: string, d: boolean): number => {
      if (l.startsWith("@img ") || l.startsWith("@n ")) return 0;
      if (l.startsWith("@k ")) return para([{ t: l.slice(3).toUpperCase() }], { size: 6.8, lead: 11, indent, color: ACC, dry: d });
      if (l.startsWith("@t ")) return para(inline(l.slice(3)), { size: 14, lead: 18, face: disp, indent, dry: d });
      if (l.startsWith("@m ")) return para(inline(l.slice(3)), { size: SZ - 1, lead: LD - 2, indent, color: MUTED, dry: d });
      if (l.startsWith("@c ")) {
        if (!d) { y -= 18; l.slice(3).split(/\s+/).forEach((h, i) => { const v = parseInt(h.replace("#", ""), 16); if (Number.isFinite(v)) page.drawCircle({ x: M.x + indent + 7 + i * 19, y: y + 5, size: 6.5, color: rgb((v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255), borderColor: ACC, borderWidth: 0.4 }); }); }
        return 18;
      }
      return para(inline(l), { size: SZ, lead: LD, indent, dry: d });
    };
    const h = Math.max(ls.reduce((a, l) => a + put(l, true), 0), lh + 4) + Math.max(4, 13 + (LD - 15) * 6);
    if (dry) return h;
    clearFloat(); need(h);
    const top = y;
    if (im) { cover(page, im, M.x, top - 4 - lh, lw, lh); page.drawRectangle({ x: M.x, y: top - 4 - lh, width: lw, height: lh, borderColor: ACC, borderWidth: 0.5 }); }
    else if (num) draw(page, num, M.x + (lw - width(num, disp, 34)) / 2, top - 32, disp, 34, ACC);
    for (const l of ls) put(l, false);
    y = top - h;
    return h;
  };
  /** About how tall a block will be once drawn (without drawing it). */
  const hOf = (b: string): number => {
    const ls = b.split("\n").map((l) => l.trim());
    if (b === "---") return 24;
    if (/^!\[/.test(b)) { const m = /^!\[([^\]]*)\]\(([^)\s]+)\)/.exec(b); return m && o.images?.[m[2]!] ? (m[2]!.endsWith("#small") ? 92 : Math.min(420, o.layout?.imageMaxH ?? 300)) + (m[1] ? 26 : 14) : 0; }
    if (/^@(img|n|k|t|m|c) /.test(b)) return side(b, true);
    if (b.startsWith("### ")) return 12 + para(inline(b.slice(4)), { size: 12.5, lead: 17, face: bold, dry: true });
    if (b.startsWith("## ")) return 20 + para(inline(b.slice(3)), { size: 17, lead: 22, face: disp, dry: true });
    if (b.startsWith("^ ")) return 10 + para(inline(b.slice(2)), { size: 13, lead: 19, face: disp, dry: true });
    if (b.startsWith("> ")) return 6 + para(inline(b.replace(/^> ?/gm, "")), { size: 11.5, lead: 17, face: disp, indent: 16, dry: true });
    if (ls.every((l) => /^[-*] /.test(l)) || ls.every((l) => /^\d+[.)] /.test(l))) return 6 + ls.reduce((a, l) => a + para(inline(l.replace(/^([-*]|\d+[.)]) /, "")), { size: SZ, lead: LD, indent: 16, dry: true }), 0);
    return 7 + ls.reduce((a, l) => a + para(inline(l), { size: SZ, lead: LD, dry: true }), 0);
  };
  // The lines of the index are written now, the page numbers and the links at the end, when the parts have their place.
  const index: { row: { page: PDFPage; y: number; x0: number; x1: number }; to?: { page: PDFPage; y: number } }[] = [];
  if (withIndex) {
    need(indexH);
    y -= 11;
    draw(page, o.toc!, M.x, y, disp, 12);
    y -= 3;
    const cw = two ? (W - 22) / 2 : W, top = y;
    heads.forEach((h, i) => {
      const x0 = M.x + (two && i >= rowsN ? cw + 22 : 0), x1 = x0 + cw, yy = top - ((two ? i % rowsN : i) + 1) * ROW + 1;
      let t = inline(h.split("\n")[0]!.slice(3)).map((x) => x.t).join("");
      while (width(t, sans, 8.5) > cw - 26 && /\s/.test(t)) t = t.replace(/\s*\S+…?$/, "") + "…";
      const end = draw(page, t, x0, yy, sans, 8.5);
      if (end + 6 < x1 - 18) page.drawLine({ start: { x: end + 5, y: yy + 2 }, end: { x: x1 - 16, y: yy + 2 }, thickness: 0.5, color: ACC, dashArray: [0.6, 3.2] });
      index.push({ row: { page, y: yy, x0, x1 } });
    });
    y = top - rowsN * ROW - 9;
    strip(page, y, M.x + W * 0.3, M.x + W * 0.7);
    y -= 4;
  }
  let part = 0;
  let pending: { im: PDFImage; cap: string } | null = null;
  const FW = 104;
  const placeFloat = () => {
    if (!pending) return;
    const { im, cap } = pending;
    const fh = Math.min(FW * 1.5, (FW / im.width) * im.height);
    const words = cap ? cap.split(" ") : [];
    const out: string[] = [];
    let ln = "";
    for (const wd of words) { const t = ln ? `${ln} ${wd}` : wd; if (width(t, sans, 7.5) > FW && ln) { out.push(ln); ln = wd; } else ln = t; }
    if (ln) out.push(ln);
    const capH = Math.min(3, out.length) * 9.5;
    if (y - (fh + capH + 18) < M.bottom) return; // not here: the next block tries again
    if (float && float.page === page && y > float.bottom) return; // one picture at a time
    pending = null;
    const x = M.x + W - FW;
    const top = y - 4;
    cover(page, im, x, top - fh, FW, fh);
    page.drawRectangle({ x, y: top - fh, width: FW, height: fh, borderColor: ACC, borderWidth: 0.5 });
    let cy = top - fh - 10;
    for (const l of out.slice(0, 3)) { draw(page, l, x + (FW - width(l, sans, 7.5)) / 2, cy, sans, 7.5, MUTED); cy -= 9.5; }
    float = { page, bottom: cy - 2, w: FW };
  };
  let drawn = 0;
  for (const [bi, b] of blocks.entries()) {
    // A small picture still waiting: beside this block, if the page has room now.
    if (pending && !/^!\[/.test(b) && b !== "---") placeFloat();
    // Before a title: never leave it alone at the bottom of a page.
    if (flow !== "classic" && (b.startsWith("## ") || b.startsWith("### "))) {
      const head = hOf(b);
      const nb = blocks[bi + 1], next = nb && !nb.startsWith("## ") ? hOf(nb) : 0;
      const whole = !!nb && /^@/.test(nb); // a picture with its words is never split: the title goes with all of it
      if (flow === "section" && b.startsWith("## ") && drawn > 0 && y < A4.h - M.top - 1) { float = null; newPage(); }
      else if (flow === "linear") need(head + (whole ? next : Math.min(next, LD * 3 + 7))); // the title with at least three lines of its text
      else if (b.startsWith("## ")) {
        // The whole section, up to the next «## ».
        let sec = head;
        for (let j = bi + 1; j < blocks.length && !blocks[j]!.startsWith("## "); j++) sec += hOf(blocks[j]!);
        const left = y - M.bottom;
        if (sec <= ROOM * 0.92 && sec > left) newPage(); // fits on one page, not in what is left: start it on a new one
        else need(head + (whole ? next : Math.min(next, LD * 5 + 7))); // a long section: the title with at least five lines of its text
      } else need(head + Math.min(next, LD * 4 + 7));
    }
    drawn++;
    const lines = b.split("\n").map((l) => l.trim());
    if (b === "---") { clearFloat(); need(24); y -= 16; page.drawLine({ start: { x: A4.w / 2 - 24, y }, end: { x: A4.w / 2 + 24, y }, thickness: 0.8, color: ACC }); y -= 8; continue; }
    if (/^!\[/.test(b)) {
      // A picture of the body, when its bytes were given; otherwise it is left out.
      const m = /^!\[([^\]]*)\]\(([^)\s]+)\)/.exec(b);
      const bytes = m ? o.images?.[m[2]!] : undefined;
      const im = bytes ? await embed(bytes) : null;
      if (im && m) {
        const cap = m[1] ? (m[1].length > 60 ? m[1].slice(0, 58) + "…" : m[1]) : "";
        if (m[2]!.endsWith("#small")) {
          // Small picture: on the right, the text runs beside it (like on the site). When it does not fit in what is left
          // of the page, the text goes on and the picture waits for the next block that has room.
          pending = { im, cap };
          placeFloat();
          continue;
        }
        clearFloat();
        if (m[2] === "chart:mid") {
          // The chart: whole, centred.
          const iw = Math.min(W, im.width);
          const ih = (iw / im.width) * im.height;
          const h = Math.min(ih, Math.max(120, Math.min(420, o.layout?.imageMaxH ?? 300)));
          const w2 = (h / ih) * iw;
          need(h + (cap ? 22 : 10));
          y -= h + 4;
          page.drawImage(im, { x: M.x + (W - w2) / 2, y, width: w2, height: h });
          if (cap) { y -= 12; draw(page, cap, M.x + (W - width(cap, sans, 8)) / 2, y, sans, 8, MUTED); }
          y -= 10;
        } else {
          // Any other picture: a banner strip across the text width, cut to fit, caption under it.
          const h = Math.max(70, Math.min(200, o.layout?.stripH ?? 120));
          need(h + (cap ? 30 : 18));
          y -= 6;
          cover(page, im, M.x, y - h, W, h);
          y -= h;
          if (cap) { y -= 11; draw(page, cap, M.x + (W - width(cap, sans, 7.5)) / 2, y, sans, 7.5, MUTED); }
          y -= 12;
        }
      }
      continue;
    }
    if (/^@(img|n|k|t|m|c) /.test(b)) { side(b); continue; }
    if (b.startsWith("### ")) { need(40); y -= 10; para(inline(b.slice(4)), { size: 12.5, lead: 17, face: bold }); y -= 2; continue; }
    if (b.startsWith("## ")) { need(56); const at = index[part++]; if (at) at.to = { page, y }; y -= 16; para(inline(b.slice(3)), { size: 17, lead: 22, face: disp }); y -= 4; continue; }
    if (b.startsWith("^ ")) { y -= 4; para(inline(b.slice(2)), { size: 13, lead: 19, face: disp }); y -= 6; continue; }
    if (b.startsWith("> ")) {
      const top = y;
      para(inline(b.replace(/^> ?/gm, "")), { size: 11.5, lead: 17, face: disp, indent: 16 });
      if (top > y) page.drawLine({ start: { x: M.x + 2, y: Math.min(top - 4, A4.h - M.top) }, end: { x: M.x + 2, y: y - 4 }, thickness: 1.2, color: ACC });
      y -= 6; continue;
    }
    if (lines.every((l) => /^[-*] /.test(l))) {
      for (const l of lines) para(inline(l.slice(2)), { size: SZ, lead: LD, indent: 14, first: "•" });
      y -= 6; continue;
    }
    if (lines.every((l) => /^\d+[.)] /.test(l))) {
      for (const l of lines) { const n = /^(\d+)/.exec(l)![1]!; para(inline(l.replace(/^\d+[.)] /, "")), { size: SZ, lead: LD, indent: 16, first: `${n}.` }); }
      y -= 6; continue;
    }
    // A paragraph; single line breaks are kept.
    for (const l of lines) para(inline(l), { size: SZ, lead: LD });
    y -= 7;
  }

  clearFloat();
  if (o.closing) {
    // The closing band follows the text (no empty space before it); a new page only if it does not fit.
    const H = fit.band;
    if (y - (H + 40) < M.bottom) newPage();
    const top = y - 30;
    strip(page, top + 14);
    const bn = o.closing.banner ? await embed(o.closing.banner) : null;
    if (bn) {
      cover(page, bn, M.x, top - H, W, H);
      page.drawRectangle({ x: M.x, y: top - H, width: W, height: H, color: rgb(0.05, 0.03, 0.07), opacity: 0.3 });
    } else page.drawRectangle({ x: M.x, y: top - H, width: W, height: H, color: rgb(0.09, 0.06, 0.1) });
    const CREAM = rgb(0.95, 0.91, 0.86);
    const nm = "House of Venus";
    draw(page, nm, M.x + (W - width(nm, disp, 22)) / 2, top - H * 0.476, disp, 22, CREAM);
    star(page, M.x + W / 2, top - H * 0.62, 2.6, GOLD);
    const u = "HOUSEOFVENUS.PL";
    draw(page, u, M.x + (W - width(u, sans, 7)) / 2, top - H * 0.81, sans, 7, rgb(0.9, 0.79, 0.55));
    y = M.bottom;
  }
  for (const { row, to } of index) {
    if (!to) continue;
    const num = String(pages.indexOf(to.page) + 1);
    draw(row.page, num, row.x1 - width(num, sans, 8.5), row.y, sans, 8.5, ACC);
    row.page.node.addAnnot(doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [row.x0, row.y - 3, row.x1, row.y + 9], Border: [0, 0, 0], Dest: [to.page.ref, "XYZ", null, to.y, null] })));
  }
  // Header line and page numbers on every page.
  const n = pages.length;
  pages.forEach((pg, i) => {
    if (!(hero && i === 0)) {
      pg.drawLine({ start: { x: M.x, y: A4.h - 40 }, end: { x: A4.w - M.x, y: A4.h - 40 }, thickness: 0.4, color: ACC });
      draw(pg, "HOUSE OF VENUS", M.x, A4.h - 34, sans, 7, MUTED);
      const t = o.title.length > 60 ? o.title.slice(0, 58) + "…" : o.title;
      draw(pg, t, A4.w - M.x - width(t, sans, 7), A4.h - 34, sans, 7, MUTED);
    }
    pg.drawLine({ start: { x: M.x, y: 42 }, end: { x: A4.w - M.x, y: 42 }, thickness: 0.4, color: ACC });
    const f = site.length > 90 ? site.slice(0, 88) + "…" : site;
    draw(pg, f, M.x, 30, sans, 7, MUTED);
    const num = `${i + 1} / ${n}`;
    draw(pg, num, A4.w - M.x - width(num, sans, 7), 30, sans, 7, MUTED);
  });
  return { doc, pages: n, last: onPage === page ? count : 0 };
}
