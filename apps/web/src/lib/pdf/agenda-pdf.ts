/**
 * The agenda of a year (G36): cover, the year on one page, twelve months, how to read the numbers, pages for notes. Two styles: «lux» (pictures, a grid with the
 * days) and «classic» (white, little ink, one line a day). A4, or A5 made from the same drawing. Runs in the browser; the date of birth never leaves the device.
 */
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, clip, endPath, popGraphicsState, pushGraphicsState, rectangle, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import type { AgendaMonth } from "../year-agenda";
import { PDF_FONTS } from "../pdf-fonts";

export type AgendaTexts = {
  title: string; owner?: string; sub: string; yearT: string; yearX: string; heads: [string, string, string, string, string]; months: string[]; week: string[]; notes: string; intent: string; day: string; readT: string; readX: string; doT: string; noT: string; moonT: string; moon: [string, string, string, string];
  /** By number 1–9. */ n: Record<number, { t: string; x: string; wear: string; yes: string; no: string }>; /** By arcanum. */ arc: (n: number) => { name: string; x: string }; signs: Record<string, string>; hour: (d: Date) => string; site: string; monthNumber: string;
};
export type AgendaOpts = { year: number; yearNumber: number; months: AgendaMonth[]; style: "lux" | "classic"; size: "A4" | "A5"; t: AgendaTexts; cover?: Uint8Array | null; arcs?: Record<number, Uint8Array> };
type Face = { L: PDFFont; X: PDFFont; cs: Set<number> };
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), W = 595.28, H = 841.89, X0 = 46, X1 = W - 46, WW = X1 - X0;

export async function agendaPdf(o: AgendaOpts): Promise<Uint8Array> {
  const doc = await PDFDocument.create(), lux = o.style === "lux", T = o.t; doc.registerFontkit(fontkit); doc.setTitle(`${T.title} ${o.year}`); doc.setAuthor("House of Venus");
  const face = async (l: string, x: string): Promise<Face> => { const L = await doc.embedFont(b64(l), { subset: true }), X = await doc.embedFont(b64(x), { subset: true }); return { L, X, cs: new Set(L.getCharacterSet()) }; };
  const sans = await face(PDF_FONTS.sansL, PDF_FONTS.sansX), bold = await face(PDF_FONTS.boldL, PDF_FONTS.boldX), disp = await face(PDF_FONTS.dispL, PDF_FONTS.dispX);
  const INK = lux ? rgb(0.13, 0.07, 0.11) : rgb(0.08, 0.08, 0.09), SOFT = lux ? rgb(0.45, 0.37, 0.4) : rgb(0.4, 0.4, 0.42), GOLD = lux ? rgb(0.66, 0.49, 0.24) : rgb(0.3, 0.3, 0.32), LINE = lux ? rgb(0.86, 0.79, 0.68) : rgb(0.78, 0.78, 0.8), PAPER = rgb(0.985, 0.968, 0.94), NIGHT = rgb(0.086, 0.043, 0.075), CREAM = rgb(0.965, 0.925, 0.875);
  const parts = (s: string, f: Face) => { const out: { s: string; f: PDFFont }[] = []; for (const c of s) { const g = f.cs.has(c.codePointAt(0)!) ? f.L : f.X, l = out[out.length - 1]; if (l && l.f === g) l.s += c; else out.push({ s: c, f: g }); } return out; };
  const wide = (s: string, size: number, f = sans) => parts(s, f).reduce((a, p) => a + p.f.widthOfTextAtSize(p.s, size), 0);
  let pg!: PDFPage; const pages: PDFPage[] = [];
  /** `y` from the top. */
  const put = (s: string, x: number, y: number, size: number, f = sans, color: RGB = INK, at: "l" | "c" | "r" = "l") => { let cx = at === "l" ? x : x - wide(s, size, f) / (at === "c" ? 2 : 1); for (const p of parts(s, f)) { pg.drawText(p.s, { x: cx, y: H - y, size, font: p.f, color }); cx += p.f.widthOfTextAtSize(p.s, size); } };
  const wrap = (s: string, w: number, size: number, f = sans) => { const out: string[] = []; let l = ""; for (const x of s.split(/\s+/)) { const n = l ? `${l} ${x}` : x; if (l && wide(n, size, f) > w) { out.push(l); l = x; } else l = n; } if (l) out.push(l); return out; };
  const para = (s: string, x: number, y: number, w: number, size: number, lead = size * 1.45, f = sans, color: RGB = INK) => { for (const l of wrap(s, w, size, f)) { put(l, x, y, size, f, color); y += lead; } return y; };
  const fit = (s: string, w: number, size: number, f = disp) => { while (wide(s, size, f) > w && size > 8) size -= 0.5; return size; };
  const rule = (x: number, y: number, x2: number, t = 0.6, color: RGB = LINE) => pg.drawLine({ start: { x, y: H - y }, end: { x: x2, y: H - y }, thickness: t, color });
  const page = (bg?: RGB, foot = true) => { pg = doc.addPage([W, H]); pages.push(pg); if (bg) pg.drawRectangle({ x: 0, y: 0, width: W, height: H, color: bg }); if (foot) { put(T.site, X0, H - 26, 8, sans, SOFT); put(String(pages.length), X1, H - 26, 8, sans, SOFT, "r"); } };
  const image = async (b?: Uint8Array | null): Promise<PDFImage | null> => { if (!b) return null; try { return b[0] === 0x89 ? await doc.embedPng(b) : await doc.embedJpg(b); } catch { return null; } };
  const cover = (im: PDFImage, x: number, y: number, w: number, h: number, fy = 0.5) => { const k = Math.max(w / im.width, h / im.height), iw = im.width * k, ih = im.height * k; pg.pushOperators(pushGraphicsState(), rectangle(x, H - y - h, w, h), clip(), endPath()); pg.drawImage(im, { x: x - (iw - w) / 2, y: H - y - h - (ih - h) * (1 - fy), width: iw, height: ih }); pg.pushOperators(popGraphicsState()); };
  /** New, first quarter, full, last quarter. */
  const moon = (q: number, x: number, y: number, r: number) => { const dark = lux ? NIGHT : INK, lit = lux ? rgb(0.95, 0.86, 0.66) : rgb(1, 1, 1); pg.drawCircle({ x, y: H - y, size: r, color: q === 2 ? lit : dark, borderColor: dark, borderWidth: 0.6 }); if (q === 1 || q === 3) pg.drawSvgPath(`M0 ${-r}A${r} ${r} 0 0 ${q === 1 ? 1 : 0} 0 ${r}Z`, { x, y: H - y, color: lit, borderColor: dark, borderWidth: 0.4 }); };
  const arcs: Record<number, PDFImage | null> = {}; if (lux) for (const m of o.months) arcs[m.arc] ??= await image(o.arcs?.[m.arc]);
  const bg = lux ? PAPER : undefined, cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  // Cover
  const front = lux ? await image(o.cover) : null; page(lux ? NIGHT : undefined, false);
  if (lux) { if (front) cover(front, 0, 0, W, 560, 0.4); pg.drawRectangle({ x: 0, y: 0, width: W, height: H - 560, color: NIGHT }); put(String(o.year), X0, 660, 92, disp, rgb(0.89, 0.79, 0.56)); let y = 706; for (const l of wrap(T.title, WW, 27, disp)) { put(l, X0, y, 27, disp, CREAM); y += 32; } if (T.owner) { put(T.owner, X0, y + 2, 17, disp, rgb(0.89, 0.79, 0.56)); y += 26; } put("House of Venus", X0, H - 40, 13, disp, CREAM); put(T.site, X1, H - 40, 9, sans, CREAM, "r"); }
  else { rule(X0, 150, X1, 1.4, INK); put(String(o.year), X0, 262, 104, disp); let y = 316; for (const l of wrap(T.title, WW, 29, disp)) { put(l, X0, y, 29, disp); y += 35; } if (T.owner) { put(T.owner, X0, y + 6, 18, disp, SOFT); y += 30; } para(T.sub, X0, y + 26, 330, 12, 18, sans, SOFT); rule(X0, H - 82, X1, 0.6, INK); put("House of Venus", X0, H - 60, 14, disp); put(T.site, X1, H - 60, 9, sans, SOFT, "r"); }

  // The year on one page
  page(bg); put(T.yearT, X0, 84, 32, disp); put(String(o.yearNumber), X1, 90, 54, disp, GOLD, "r"); { let y = para(T.n[o.yearNumber]?.x ?? "", X0, 112, WW - 90, 11.5, 17, sans, SOFT); y = Math.max(y + 16, 172); const C = [X0, X0 + 92, X0 + 236, X0 + 366, X0 + 436]; T.heads.forEach((h, i) => put(h, C[i]!, y, 9.5, bold, GOLD)); y += 10; rule(X0, y, X1, 1, GOLD);
    for (const m of o.months) { const c = y + 27, nw = m.moons.filter((x) => x.q === 0), fl = m.moons.filter((x) => x.q === 2); put(cap(T.months[m.m]!), C[0]!, c, 14, disp); put(String(m.n), C[1]!, c + 1, 18, disp, GOLD); const kw = wrap(T.n[m.n]!.t, 116, 10.5); kw.slice(0, 2).forEach((l, i) => put(l, C[1]! + 22, c - (kw.length > 1 ? 6 : 0) + i * 12.5, 10.5)); const an = wrap(T.arc(m.arc).name, 122, 10.5); an.slice(0, 2).forEach((l, i) => put(l, C[2]!, c - (an.length > 1 ? 6 : 0) + i * 12.5, 10.5)); nw.forEach((x, i) => { moon(0, C[3]! + 6, c - 4 + i * 13 - (nw.length - 1) * 6, 4.4); put(String(x.d), C[3]! + 16, c + i * 13 - (nw.length - 1) * 6, 11); }); fl.forEach((x, i) => { moon(2, C[4]! + 6, c - 4 + i * 13 - (fl.length - 1) * 6, 4.4); put(String(x.d), C[4]! + 16, c + i * 13 - (fl.length - 1) * 6, 11); }); y += 46; rule(X0, y, X1); }
    para(T.yearX, X0, y + 26, WW, 10, 15, sans, SOFT); }

  // Months
  for (const m of o.months) {
    const n = T.n[m.n]!, a = T.arc(m.arc), name = cap(T.months[m.m]!); page(bg);
    if (lux) {
      const im = arcs[m.arc] ?? null; pg.drawRectangle({ x: 0, y: H - 232, width: W, height: 232, color: NIGHT }); const cw = im ? 118 : 0, ch = 177; if (im) { cover(im, X1 - cw, 28, cw, ch); pg.drawRectangle({ x: X1 - cw, y: H - 28 - ch, width: cw, height: ch, borderColor: rgb(0.79, 0.64, 0.42), borderWidth: 0.8 }); }
      const w = WW - cw - 26; put(name, X0, 78, fit(name, w - 60, 44), disp, CREAM); put(String(m.n), X0 + w, 78, 44, disp, rgb(0.89, 0.79, 0.56), "r"); put(n.t, X0, 109, 15, disp, rgb(0.89, 0.79, 0.56)); let y = para(n.x, X0, 131, w, 10.5, 15, sans, CREAM); y = para(`${a.name}. ${a.x}`, X0, y + 6, w, 9.5, 13.5, sans, rgb(0.82, 0.76, 0.75));
      const gy = 256, cw7 = WW / 7, rows = Math.ceil((m.first + m.days.length) / 7), rh = Math.min(74, 408 / rows); T.week.forEach((d, i) => put(d, X0 + cw7 * i + 5, gy, 9, bold, i > 4 ? GOLD : SOFT)); rule(X0, gy + 8, X1, 1, GOLD);
      m.days.forEach((k, i) => { const at = m.first + i, cx = X0 + cw7 * (at % 7), cy = gy + 8 + rh * Math.floor(at / 7), q = m.moons.find((x) => x.d === i + 1); if (k === 6 || k === m.n) pg.drawRectangle({ x: cx, y: H - cy - rh, width: cw7, height: rh, color: rgb(0.968, 0.92, 0.83) }); put(String(i + 1), cx + 5, cy + 19, 15, disp); put(String(k), cx + cw7 - 6, cy + rh - 7, 9.5, bold, GOLD, "r"); if (q) moon(q.q, cx + cw7 - 11, cy + 13, 5); });
      for (let r = 1; r <= rows; r++) rule(X0, gy + 8 + rh * r, X1); for (let c = 1; c < 7; c++) pg.drawLine({ start: { x: X0 + cw7 * c, y: H - gy - 8 }, end: { x: X0 + cw7 * c, y: H - gy - 8 - rh * rows }, thickness: 0.4, color: LINE });
      let b = gy + 8 + rh * rows + 24; m.moons.filter((x) => x.q === 0 || x.q === 2).forEach((x, i) => { const px = X0 + (i % 2) * (WW / 2); moon(x.q, px + 5, b - 3.5 + Math.floor(i / 2) * 15, 4.4); put(`${T.moon[x.q]}, ${T.signs[x.sign]}: ${x.d}, ${T.hour(x.at)}`, px + 15, b + Math.floor(i / 2) * 15, 9.5, sans, SOFT); }); b += Math.ceil(m.moons.filter((x) => x.q === 0 || x.q === 2).length / 2) * 15 + 6;
      para(n.wear, X0, b, WW, 9.5, 14); if (b + 44 < H - 60) { put(T.intent, X0, b + 40, 13, disp); for (let y2 = b + 62; y2 < H - 44; y2 += 21) rule(X0, y2, X1); }
    } else {
      put(name, X0, 78, 34, disp); put(String(m.n), X1, 82, 48, disp, INK, "r"); put(n.t, X0, 102, 13, disp, SOFT); let y = para(n.x, X0, 121, WW - 70, 10, 14.5); y = para(`${a.name}. ${a.x}`, X0, y + 2, WW - 70, 9.5, 13.5, sans, SOFT); y = para(n.wear, X0, y + 2, WW - 70, 9.5, 13.5, sans, SOFT);
      const top = Math.max(y + 12, 196), rh = (H - 52 - top - 12) / 31; [T.day, "", T.monthNumber, T.moonT, T.notes].forEach((h, i) => h && put(h, [X0, 0, X0 + 84, X0 + 128, X0 + 262][i]!, top, 8.5, bold)); rule(X0, top + 6, X1, 1, INK);
      m.days.forEach((k, i) => { const wd = (m.first + i) % 7, yy = top + 6 + rh * i, c = yy + rh / 2 + 3.4, q = m.moons.find((x) => x.d === i + 1); if (wd > 4) pg.drawRectangle({ x: X0, y: H - yy - rh, width: WW, height: rh, color: rgb(0.95, 0.95, 0.955) }); put(String(i + 1), X0 + 16, c, 11, bold, INK, "r"); put(T.week[wd]!, X0 + 24, c, 9.5, sans, SOFT); put(String(k), X0 + 92, c, 11, disp); if (q) { moon(q.q, X0 + 133, yy + rh / 2, 4.2); put(`${T.moon[q.q]}, ${T.signs[q.sign]}`, X0 + 143, c, fit(`${T.moon[q.q]}, ${T.signs[q.sign]}`, 112, 8.5, sans), sans, SOFT); } rule(X0, yy + rh, X1, 0.45); });
    }
  }

  // How to read the numbers
  page(bg); put(T.readT, X0, 84, 32, disp); { let y = para(T.readX, X0, 110, WW, 11, 16.5, sans, SOFT) + 12; for (let k = 1; k <= 9; k++) { rule(X0, y, X1); const n = T.n[k]!; put(String(k), X0, y + 34, 30, disp, GOLD); put(n.t, X0 + 40, y + 22, 13.5, disp); const w = (WW - 52) / 2, a = para(`${T.doT} ${n.yes}`, X0 + 40, y + 39, w, 9.5, 13.2), b = para(`${T.noT} ${n.no}`, X0 + 52 + w, y + 39, w, 9.5, 13.2, sans, SOFT); y = Math.max(a, b, y + 52) + 4; } }
  // Notes
  for (let i = 0; i < 2; i++) { page(bg); put(T.notes, X0, 84, 28, disp); for (let y = 122; y < H - 48; y += 25) rule(X0, y, X1); }
  if (o.size === "A5") for (const p of pages) p.scale(0.7071, 0.7071);
  return doc.save();
}
