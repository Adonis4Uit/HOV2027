// Dashboard: labels with a QR code for the stockroom and a sheet of one piece, printed from a clean window (23/12, ideas 57 and 13).
import qrcode from "qrcode-generator";
import type { AdminLang } from "./admin-print-text";
import { PRINT_TEXT } from "./admin-print-text";
import { lightUrl } from "./light-img";
import { pieceText, type PieceI18n } from "./piece-i18n";

export type PrintPiece = { slug: string; title: string; size?: string | null; price: number; price_eur?: number | null; maker?: string | null; origin?: string | null; year?: number | null; era?: string | null; fabric?: string | null; color?: string | null; condition?: string | null; measurements?: string | null; note?: string | null; images?: string[]; venus?: string[]; i18n?: PieceI18n | null };
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const full = (u: string) => new URL(u, location.origin).href;
const link = (slug: string, lang: string) => `${location.origin}/${lang}/shop/${slug}`;
function qr(value: string): string {
  const q = qrcode(0, "M"); q.addData(value); q.make(); const n = q.getModuleCount(); let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path d="${d}" fill="#000"/></svg>`;
}
const money = (n: number, cur: "PLN" | "EUR", lang: string) => new Intl.NumberFormat(lang, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(n);

/** Opens the window at the tap (so that the browser allows it), writes the page and prints when the pictures are ready. */
function out(title: string, css: string, body: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font:11pt/1.45 Georgia,"Times New Roman",serif;color:#17110f;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}${css}</style></head><body>${body}</body></html>`);
  w.document.close();
  let done = false; const go = () => { if (done) return; done = true; w.focus(); w.print(); };
  if (w.document.readyState === "complete") setTimeout(go, 400); else w.addEventListener("load", () => setTimeout(go, 150));
  setTimeout(go, 6000);
  return true;
}

/** Labels, 24 on an A4 sheet (three by eight, 70 × 37 mm, the common sticker format). */
export function printLabels(list: PrintPiece[], lang: AdminLang): boolean {
  const one = (p: PrintPiece) => `<div class="l"><div class="q">${qr(link(p.slug, "pl"))}</div><div class="t"><b>${esc(p.title)}</b><span>${[p.size, p.era].filter(Boolean).map(esc).join(" · ")}</span><strong>${money(Number(p.price), "PLN", "pl")}</strong><small>${esc(p.slug.slice(0, 34))}</small></div></div>`;
  const pages: string[] = []; for (let i = 0; i < list.length; i += 24) pages.push(`<section>${list.slice(i, i + 24).map(one).join("")}</section>`);
  return out(PRINT_TEXT[lang].labels, `@page{size:A4;margin:0}section{display:grid;grid-template-columns:repeat(3,70mm);grid-auto-rows:37mm;width:210mm;height:296mm;page-break-after:always;overflow:hidden}.l{display:flex;gap:3mm;align-items:center;padding:4mm;overflow:hidden}.q{flex:0 0 25mm}.q svg{display:block;width:25mm;height:25mm}.t{min-width:0;display:flex;flex-direction:column;gap:.6mm}.t b{font-size:9.5pt;line-height:1.15;max-height:11mm;overflow:hidden;font-weight:400}.t span{font-size:8pt}.t strong{font-size:12pt;font-weight:400}.t small{font:6pt/1.1 monospace;color:#555;word-break:break-all}`, pages.join(""));
}

/** One piece on an A4 sheet: photos, details, note, price and QR. */
export function printSheet(x: PrintPiece, lang: AdminLang, signs: Record<string, string>): boolean {
  const say = (f: "title" | "origin" | "fabric" | "color" | "condition" | "measurements" | "note") => pieceText(f, x[f], x.i18n, lang);
  const p = { ...x, title: say("title"), origin: say("origin"), fabric: say("fabric"), color: say("color"), condition: say("condition"), measurements: say("measurements"), note: say("note") };
  const t = PRINT_TEXT[lang], pics = (p.images ?? []).slice(0, 3).map((u) => full(lightUrl(u, 828, 85)));
  const rows = ([[t.maker, p.maker], [t.origin, p.origin], [t.year, p.year ?? p.era], [t.size, p.size], [t.measures, p.measurements], [t.fabric, p.fabric], [t.colour, p.color], [t.condition, p.condition], [t.venus, (p.venus ?? []).map((s) => signs[s] ?? s).join(", ")]] as [string, unknown][]).filter(([, v]) => v);
  return out(p.title, `@page{size:A4;margin:14mm}h1{font-size:26pt;font-weight:400;line-height:1.08}header{display:flex;justify-content:space-between;gap:8mm;border-bottom:.4mm solid #b08d57;padding-bottom:5mm;margin-bottom:6mm}header p{color:#8a6a3c;font-size:10pt;margin-bottom:1.5mm}.q{flex:0 0 26mm;text-align:center;font-size:7pt}.q svg{width:26mm;height:26mm;display:block;margin-bottom:1mm}.p{display:grid;grid-template-columns:${pics.length > 1 ? "2fr 1fr" : "1fr"};gap:4mm;height:112mm;margin-bottom:7mm}.p img{width:100%;height:100%;object-fit:contain;background:#f6f1e8;min-height:0}.p div{display:grid;gap:4mm;min-height:0}.p>*{min-height:0;overflow:hidden}dl{columns:2;column-gap:10mm}dl div{break-inside:avoid;display:flex;gap:3mm;padding:1.6mm 0;border-bottom:.2mm solid #ddd2bf}dt{flex:0 0 28mm;color:#8a6a3c;font-size:9.5pt}dd{min-width:0}.n{margin-top:6mm;white-space:pre-line}.c{margin-top:6mm;font-size:20pt}`,
    `<header><div><p>House of Venus</p><h1>${esc(p.title)}</h1></div><div class="q">${qr(link(p.slug, lang))}${esc(location.host)}</div></header>${pics.length ? `<div class="p"><img src="${esc(pics[0])}" alt="">${pics.length > 1 ? `<div>${pics.slice(1).map((u) => `<img src="${esc(u)}" alt="">`).join("")}</div>` : ""}</div>` : ""}<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${p.note ? `<p class="n">${esc(p.note)}</p>` : ""}<p class="c">${money(Number(p.price), "PLN", lang)}${p.price_eur ? ` · ${money(Number(p.price_eur), "EUR", lang)}` : ""}</p>`);
}
