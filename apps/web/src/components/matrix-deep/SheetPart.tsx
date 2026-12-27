"use client";
// E79: her Matrix in thin lines, to print and colour. The drawing is made here from the numbers; the colours tried on the screen are printed too, if she wants.
import { CardName } from "@/components/matrix/CardName";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons/Icon";
import { GOLD_BTN, H2, lineOf } from "@/components/mine/kit";
import { cn } from "@/lib/cn";
import { sheetPoints } from "@/lib/matrix-deep";
import { escSheet, printSheet } from "@/lib/print-sheet";
import { track } from "@/lib/track";
import { useArc, useDay } from "./bits";
import type { PartProps } from "./parts";

const INKS = ["#C9A46A", "#B3425E", "#E08A5B", "#7F9B6A", "#5E86A8", "#7A5AA0", "#D98CA0", "#3d4a63"];
type Shape = { id: string; d: string };
const pol = (a: number, r: number) => [+(500 + r * Math.cos(a)).toFixed(1), +(500 + r * Math.sin(a)).toFixed(1)] as const;
/** Petals and leaves between the lines: something to colour besides the circles. */
function shapes(): Shape[] {
  const out: Shape[] = [], T = Math.PI / 4;
  for (let i = 0; i < 8; i++) {
    const a = i * T + T / 2;
    for (const [k, r1, r2, w] of [["p", 105, 205, 0.24], ["q", 215, 325, 0.17]] as const) { const [x1, y1] = pol(a, r1), [x2, y2] = pol(a, r2), [lx, ly] = pol(a - w, (r1 + r2) / 2), [rx, ry] = pol(a + w, (r1 + r2) / 2); out.push({ id: `${k}${i}`, d: `M${x1} ${y1}Q${lx} ${ly} ${x2} ${y2}Q${rx} ${ry} ${x1} ${y1}Z` }); }
    const [mx, my] = pol(a, 372); out.push({ id: `m${i}`, d: `M${mx - 17} ${my}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z` });
    for (const s of [-1, 1]) { const b = a + s * 0.115, [x1, y1] = pol(b, 405), [x2, y2] = pol(b + s * 0.13, 462), [c1, c2] = pol(b + s * 0.02, 450), [d1, d2] = pol(b + s * 0.15, 412); out.push({ id: `l${i}${s}`, d: `M${x1} ${y1}Q${c1} ${c2} ${x2} ${y2}Q${d1} ${d2} ${x1} ${y1}Z` }); }
  }
  return out;
}
const SHAPES = shapes();

export function SheetPart({ m, date, app }: PartProps) {
  const t = useTranslations("MatrixDeep"), arc = useArc(), day = useDay(), pts = useMemo(() => sheetPoints(m), [m]), used = useMemo(() => [...new Set(pts.map((p) => p.n))].sort((a, b) => a - b), [pts]), [ink, setInk] = useState(INKS[0]!), [fill, setFill] = useState<Record<string, string>>({}), [num, setNum] = useState(true), any = Object.keys(fill).length > 0;
  const paint = (id: string) => setFill((f) => { const c = { ...f }; if (c[id] === ink) delete c[id]; else c[id] = ink; return c; });
  const draw = (colours: boolean) => `<svg viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:178mm;display:block;margin:0 auto"><g fill="none" stroke="#111" stroke-width="1.6"><path d="M70 500 500 70 930 500 500 930Z"/><path d="M196 196H804V804H196Z"/><path d="M70 500H930M500 70V930M196 196 804 804M804 196 196 804"/><circle cx="500" cy="500" r="430"/></g><g stroke="#111" stroke-width="1.6">${SHAPES.map((s) => `<path d="${s.d}" fill="${(colours && fill[s.id]) || "#fff"}"/>`).join("")}${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="${p.r}" fill="${(colours && fill[p.k]) || "#fff"}"/><circle cx="${p.x}" cy="${p.y}" r="${p.r - 6}" fill="none" stroke-width=".8"/>`).join("")}</g>${num ? `<g font-family="Georgia,serif" text-anchor="middle" fill="#111">${pts.map((p) => `<text x="${p.x}" y="${p.y + p.r * 0.3}" font-size="${(p.r * 0.86).toFixed(0)}">${p.n}</text>`).join("")}</g>` : ""}</svg>`;
  const print = (colours: boolean) => { printSheet(`<h1>${escSheet(t("sheetName", { day: day(date) }))}</h1>${draw(colours)}<ul>${used.map((n) => `<li><i></i>${n} ${escSheet(arc.name(n))}</li>`).join("")}</ul><p class="f">${escSheet(t("sheetFoot"))} · House of Venus · houseofvenus.pl</p>`, "@page{size:A4;margin:12mm}h1{font-size:19pt;font-weight:400;text-align:center;margin-bottom:5mm}ul{list-style:none;margin:6mm 0 0;padding:0;columns:3;column-gap:8mm;font-size:10.5pt;line-height:1.9}li{break-inside:avoid}i{display:inline-block;width:4mm;height:4mm;border:.3mm solid #111;border-radius:50%;margin-right:2.5mm;vertical-align:-.6mm}.f{margin-top:6mm;text-align:center;font-size:9pt;color:#555}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}"); track("mdeep.print"); };
  return (
    <section>
      <h2 className={H2}>{t("sheetT")}</h2><p className="mt-4 max-w-2xl text-[17.5px] leading-relaxed opacity-85">{t("sheetX")}</p>
      <div className="mt-8 grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_230px]">
        <div className="rounded-[22px] bg-[#FDFBF6] p-3 text-[#1b1420] shadow-[0_30px_60px_-40px_rgba(0,0,0,.6)] sm:p-7">
          <svg viewBox="0 0 1000 1000" role="group" aria-label={t("sheetT")} className="w-full"><g fill="none" stroke="#1b1420" strokeWidth="1.8" strokeOpacity=".65"><path d="M70 500 500 70 930 500 500 930Z" /><path d="M196 196H804V804H196Z" /><path d="M70 500H930M500 70V930M196 196 804 804M804 196 196 804" /><circle cx="500" cy="500" r="430" /></g>
            <g stroke="#1b1420" strokeWidth="1.8">{SHAPES.map((s) => <path key={s.id} d={s.d} fill={fill[s.id] ?? "#FDFBF6"} onClick={() => paint(s.id)} className="cursor-pointer transition-[fill] duration-300" />)}{pts.map((p) => <g key={p.k} onClick={() => paint(p.k)} className="cursor-pointer"><circle cx={p.x} cy={p.y} r={p.r} fill={fill[p.k] ?? "#FDFBF6"} className="transition-[fill] duration-300" /><circle cx={p.x} cy={p.y} r={p.r - 6} fill="none" strokeWidth=".9" />{num && <text x={p.x} y={p.y + p.r * 0.3} textAnchor="middle" fontSize={p.r * 0.86} fill="#1b1420" stroke="none" className="pointer-events-none font-display">{p.n}</text>}</g>)}</g></svg>
        </div>
        <div className="min-w-0">
          <p className="text-[16px]">{t("inks")}</p><div role="radiogroup" aria-label={t("inks")} className="mt-3 flex flex-wrap gap-2 xl:grid xl:grid-cols-4">{INKS.map((c, i) => <button key={c} type="button" role="radio" aria-checked={ink === c} aria-label={t("ink", { n: i + 1 })} onClick={() => setInk(c)} className={cn("grid h-12 w-12 place-items-center rounded-full border-2", ink === c ? "border-current" : "border-transparent")}><span className="h-9 w-9 rounded-full" style={{ background: c }} /></button>)}</div>
          <button type="button" aria-pressed={num} onClick={() => setNum(!num)} className={cn("mt-5 inline-flex min-h-12 items-center rounded-full border px-5 text-[16px] hover:border-gold", lineOf(app))}>{t(num ? "noNumbers" : "numbers")}</button>
          {any && <button type="button" onClick={() => setFill({})} className="mt-2 block min-h-12 text-[16px] underline underline-offset-[6px]">{t("wash")}</button>}
          <button type="button" onClick={() => print(false)} className={cn(GOLD_BTN, "mt-6 w-full sm:w-auto xl:w-full xl:px-5")}><Icon name="journal" className="h-4 w-4" />{t("printBlank")}</button>
          {any && <button type="button" onClick={() => print(true)} className={cn("mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-full border px-5 text-[16.5px] hover:border-gold sm:w-auto xl:w-full", lineOf(app))}>{t("printMine")}</button>}
        </div>
      </div>
      <h3 className="mt-11 font-display text-[clamp(1.6rem,3.6vw,2.1rem)] leading-tight">{t("legend")}</h3><ul className="mt-4 columns-2 gap-8 text-[16.5px] leading-loose md:columns-3">{used.map((n) => <li key={n} className="grid break-inside-avoid grid-cols-[30px_minmax(0,1fr)] py-1.5 leading-snug"><span className="text-gold tabular-nums">{n}</span><CardName t={arc.name(n)} /></li>)}</ul>
    </section>
  );
}
