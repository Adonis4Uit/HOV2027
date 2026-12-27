// G11 · Hang tags to print, cut and tie to the garment: a front with the name, a back with the QR code that opens its page.
import qrcode from "qrcode-generator";
import { pieceText } from "./piece-i18n";
import type { PrintPiece } from "./admin-print";

export type TagLang = "pl" | "en" | "it";
export type TagOpt = { lang: TagLang; size: "s" | "m" | "l"; look: "light" | "dark" | "rose"; price: boolean; eur: boolean; sign: boolean; fabric: boolean; story: boolean; two: boolean };
export const TAG_DEFAULT: TagOpt = { lang: "pl", size: "m", look: "light", price: true, eur: false, sign: true, fabric: true, story: true, two: true };
/** Width and height in mm, how many on an A4. */
export const TAG_SIZES = { s: { w: 45, h: 75, cols: 4, rows: 3 }, m: { w: 55, h: 90, cols: 3, rows: 3 }, l: { w: 70, h: 120, cols: 2, rows: 2 } } as const;
const LOOKS = { light: ["#ffffff", "#17110f", "#8a6a3c"], dark: ["#1b1016", "#f6eee2", "#d9b878"], rose: ["#f7e6e1", "#4a1530", "#9a5a4d"] } as const;
const T = { pl: { scan: "Zeskanuj i poznaj jej historię", one: "Jeden egzemplarz", size: "Rozmiar", venus: "Dla Wenus" }, en: { scan: "Scan it and read its story", one: "The only one", size: "Size", venus: "For Venus" }, it: { scan: "Inquadra e leggi la sua storia", one: "Pezzo unico", size: "Taglia", venus: "Per Venere" } } as const;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function qr(value: string): string { const q = qrcode(0, "M"); q.addData(value); q.make(); const n = q.getModuleCount(); let d = ""; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`; return `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; }
/** The first sentence of the description, short enough for the back of a tag. */
const line = (s: string, max: number) => { const a = (s.replace(/\s+/g, " ").match(/^.*?[.!?](?=\s|$)/)?.[0] ?? s).trim(); return a.length <= max ? a : `${a.slice(0, a.lastIndexOf(" ", max - 1)).replace(/[,;:]$/, "")}…`; };

export function tagPages(list: PrintPiece[], o: TagOpt, origin: string, signs: Record<string, string>): string {
  const S = TAG_SIZES[o.size], t = T[o.lang], say = (p: PrintPiece, f: "title" | "fabric" | "note") => pieceText(f, p[f], p.i18n, o.lang), big = o.size === "l", money = (n: number, c: string) => new Intl.NumberFormat(o.lang, { style: "currency", currency: c, maximumFractionDigits: 0 }).format(n);
  const code = (p: PrintPiece) => `<div class="q">${qr(`${origin}/${o.lang}/shop/${p.slug}`)}</div>`;
  const front = (p: PrintPiece) => `<div class="g"><i class="o"></i><p class="b">House of Venus</p><h2>${esc(say(p, "title"))}</h2>${o.sign && p.venus?.length ? `<p class="v">${t.venus}<br>${esc(p.venus.slice(0, 2).map((s) => signs[s] ?? s).join(", "))}</p>` : ""}${o.two ? "" : code(p)}<p class="s">${p.size ? `${t.size} ${esc(p.size)}` : t.one}</p>${o.price ? `<p class="p">${money(Number(p.price), "PLN")}${o.eur && p.price_eur ? `<small> · ${money(Number(p.price_eur), "EUR")}</small>` : ""}</p>` : ""}</div>`;
  const back = (p: PrintPiece) => `<div class="g k"><i class="o"></i>${code(p)}<p class="c">${t.scan}</p>${o.story && say(p, "note") ? `<p class="n">${esc(line(say(p, "note"), big ? 170 : o.size === "m" ? 95 : 60))}</p>` : ""}${o.fabric && say(p, "fabric") ? `<p class="f">${esc(say(p, "fabric"))}</p>` : ""}</div>`;
  const per = S.cols * S.rows, out: string[] = [];
  for (let i = 0; i < list.length; i += per) {
    const page = list.slice(i, i + per); out.push(`<section>${page.map(front).join("")}</section>`);
    // The back is mirrored in every row: printed on both sides, turning on the long edge, it falls behind its front.
    if (o.two) { const rows: string[] = []; for (let r = 0; r < page.length; r += S.cols) { const row = page.slice(r, r + S.cols).map(back); while (row.length < S.cols) row.push('<div class="e"></div>'); rows.push(...row.reverse()); } out.push(`<section>${rows.join("")}</section>`); }
  }
  return out.join("");
}
export function tagCss(o: TagOpt): string {
  const S = TAG_SIZES[o.size], [bg, ink, gold] = LOOKS[o.look], k = o.size === "l" ? 1.3 : o.size === "m" ? 1 : 0.84;
  return `*{box-sizing:border-box;margin:0;padding:0}body{font:${9 * k}pt/1.35 Georgia,"Times New Roman",serif;color:${ink};background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:0}section{width:210mm;height:296mm;display:grid;grid-template-columns:repeat(${S.cols},${S.w}mm);grid-auto-rows:${S.h}mm;justify-content:center;align-content:center;page-break-after:always;overflow:hidden}.g{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;padding:${13 * k}mm ${4 * k}mm ${5 * k}mm;background:${bg};outline:.15mm dashed #b9b0a4;overflow:hidden}.o{position:absolute;top:${4.5 * k}mm;left:50%;width:4mm;height:4mm;margin-left:-2mm;border:.2mm solid ${gold};border-radius:50%;background:#fff}.b{font-size:${10.5 * k}pt;color:${gold}}h2{font-size:${14 * k}pt;font-weight:400;line-height:1.12;margin-top:${4 * k}mm;overflow-wrap:break-word;max-width:100%}.v{margin-top:${4 * k}mm;font-size:${9 * k}pt;font-style:italic}.s{margin-top:auto}.p{font-size:${15 * k}pt;margin-top:1mm}.p small{font-size:60%}.q{width:${27 * k}mm;height:${27 * k}mm;margin:${o.two ? 0 : 3 * k}mm auto 0}.q svg{display:block;width:100%;height:100%}.c{margin-top:${3 * k}mm;color:${gold};font-size:${8.5 * k}pt}.n{margin-top:${3 * k}mm;font-size:${9 * k}pt;line-height:1.35}.f{margin-top:auto;padding-top:1mm;font-size:${8.5 * k}pt}`;
}
export const tagDoc = (list: PrintPiece[], o: TagOpt, origin: string, signs: Record<string, string>, screen?: boolean) => `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=794"><title>House of Venus</title><style>${tagCss(o)}${screen ? "section{margin:0 auto 6mm;box-shadow:0 0 0 .3mm #ddd}" : ""}</style></head><body>${tagPages(list, o, origin, signs)}</body></html>`;
