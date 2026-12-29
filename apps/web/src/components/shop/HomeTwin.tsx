"use client";
import { useTranslations } from "next-intl";
import { useEffect, useId, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { parseMeasures } from "@/lib/lab";
import { track } from "@/lib/track";
import dynamic from "next/dynamic";
import { useFeature } from "@/components/ui/SiteUi";
const SheetMeasure = dynamic(() => import("./SheetMeasure").then((m) => m.SheetMeasure), { ssr: false });

// The piece beside a garment of the visitor's own wardrobe: the surest way to choose a size in second-hand clothes. Everything is measured flat; the notes stay on the device.
const KEYS = ["shoulders", "bust", "waist", "hips", "length", "sleeve"] as const;
type Key = (typeof KEYS)[number];
type Flat = Partial<Record<Key, number>>;
type Mine = { id: string; name: string; v: Flat };
const STORE = "hov.athome", MAX = 6, ROUND = new Set<Key>(["bust", "waist", "hips"]);
const load = (): Mine[] => { try { const x = JSON.parse(localStorage.getItem(STORE) ?? "[]") as Mine[]; return Array.isArray(x) ? x.filter((i) => i && typeof i.name === "string" && i.v).slice(0, MAX) : []; } catch { return []; } };
/** A round measure (all the way around) becomes the width on the table. */
const flatOf = (text: string | null | undefined): Flat => { const p = parseMeasures(text), out: Flat = {}; for (const k of KEYS) if (p[k]) out[k] = ROUND.has(k) && p[k]! >= 60 ? Math.round(p[k]! * 5) / 10 : p[k]; return out; };

/** The outline of a garment lying flat, in centimetres; the missing measures take the usual proportion. */
function outline(v: Flat, low: boolean): { d: string; w: number; h: number } {
  const hip = v.hips ?? (v.bust ? v.bust * 1.08 : v.waist ? v.waist * 1.32 : 48), waist = v.waist ?? (low ? hip * 0.76 : (v.bust ?? 46) * 0.9), len = v.length ?? (low ? 70 : 68), n = (x: number) => x.toFixed(1);
  if (low) { const y = Math.min(20, len * 0.4), hem = hip * 1.12; return { w: hem, h: len, d: `M${n(-waist / 2)} 0H${n(waist / 2)}Q${n(hip / 2)} ${n(y * 0.6)} ${n(hip / 2)} ${n(y)}L${n(hem / 2)} ${n(len)}H${n(-hem / 2)}L${n(-hip / 2)} ${n(y)}Q${n(-hip / 2)} ${n(y * 0.6)} ${n(-waist / 2)} 0Z` }; }
  const bust = v.bust ?? (v.shoulders ? v.shoulders * 1.16 : 46), sh = v.shoulders ?? bust * 0.86, neck = sh * 0.2, wy = Math.min(42, len * 0.6), hy = Math.min(62, len * 0.9), hem = len > 80 ? Math.max(hip, bust) * 1.16 : Math.max(hip, waist * 1.06), hh = len > 66 ? hip : hem;
  return { w: Math.max(hem, bust, sh), h: len, d: `M${n(-neck)} 0Q0 ${n(neck * 1.1)} ${n(neck)} 0L${n(sh / 2)} 4Q${n(sh / 2 - 2)} 14 ${n(bust / 2)} 21Q${n(waist / 2)} ${n(wy - 8)} ${n(waist / 2)} ${n(wy)}Q${n(hh / 2)} ${n((wy + hy) / 2)} ${n(hh / 2)} ${n(hy)}L${n(hem / 2)} ${n(len)}H${n(-hem / 2)}L${n(-hh / 2)} ${n(hy)}Q${n(-hh / 2)} ${n((wy + hy) / 2)} ${n(-waist / 2)} ${n(wy)}Q${n(-waist / 2)} ${n(wy - 8)} ${n(-bust / 2)} 21Q${n(-sh / 2 + 2)} 14 ${n(-sh / 2)} 4Z` };
}

export function HomeTwin({ measurements, title, className }: { measurements: string | null | undefined; title: string; className?: string }) {
  const t = useTranslations("HomeTwin"), id = useId(), piece = useMemo(() => flatOf(measurements), [measurements]), keys = KEYS.filter((k) => piece[k]);
  const [list, setList] = useState<Mine[]>([]), [on, setOn] = useState(""), [open, setOpen] = useState(false), [f, setF] = useState<{ name: string; v: Partial<Record<Key, string>> }>({ name: "", v: {} }), [bad, setBad] = useState(false), sheetOn = useFeature("sheetMeasure"), tm = useTranslations("SheetMeasure"), [sheet, setSheet] = useState(false);
  useEffect(() => { const x = load(); setList(x); setOn(x.find((i) => keys.some((k) => i.v[k]))?.id ?? ""); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (keys.length < 2) return null;
  const cur = list.find((x) => x.id === on), low = !piece.shoulders && !piece.bust, keep = (x: Mine[]) => { setList(x); try { localStorage.setItem(STORE, JSON.stringify(x)); } catch { /* full */ } };
  const start = (x?: Mine) => { setF(x ? { name: x.name, v: Object.fromEntries(Object.entries(x.v).map(([k, n]) => [k, String(n)])) } : { name: "", v: {} }); setBad(false); if (!x) setOn(""); setOpen(true); };
  const save = (e: React.FormEvent) => {
    e.preventDefault(); const v: Flat = {}; for (const k of KEYS) { const n = Number((f.v[k] ?? "").replace(",", ".")); if (n >= 5 && n <= 200) v[k] = Math.round(n * 10) / 10; }
    if (!keys.some((k) => v[k])) return setBad(true);
    const x: Mine = { id: cur?.id ?? `${Date.now()}`, name: f.name.trim().slice(0, 40) || t("mine"), v }; keep([x, ...list.filter((i) => i.id !== x.id)].slice(0, MAX)); setOn(x.id); setOpen(false); track("hometwin.save");
  };
  const rows = keys.map((k) => ({ k, a: piece[k]!, b: cur?.v[k] })), both = rows.filter((r) => r.b), wide = both.filter((r) => r.k !== "length" && r.k !== "sleeve").map((r) => r.a - r.b!), len = both.find((r) => r.k === "length");
  const word = !wide.length ? null : Math.min(...wide) < -2 ? "small" : Math.max(...wide) > 4 ? "big" : "same", dl = len ? Math.round((len.a - len.b!) * 10) / 10 : 0;
  const A = outline(piece, low), B = cur ? outline({ ...piece, ...cur.v }, low) : null, w = Math.max(A.w, B?.w ?? 0) + 12, h = Math.max(A.h, B?.h ?? 0) + 8, line = "border-hairline";
  const box = "mt-1.5 block h-12 w-full rounded-xl border border-hairline bg-transparent px-4 text-[17px] outline-none focus:border-gold", txt = "min-h-11 text-[16px] underline decoration-gold underline-offset-[6px] hover:text-gold";
  return (
    <section aria-labelledby={`${id}t`} className={cn("rounded-3xl border p-5 sm:p-7", line, className)}>
      <h2 id={`${id}t`} className="font-display text-[1.7rem] leading-tight">{t("title")}</h2>
      <p className="mt-2 text-[16px] leading-relaxed text-muted">{t("lead")}</p>
      {!!list.length && <div role="group" aria-label={t("which")} className="mt-4 flex flex-wrap gap-2">{list.map((x) => <button key={x.id} type="button" aria-pressed={on === x.id} onClick={() => { setOn(x.id); setOpen(false); }} className={cn("min-h-11 max-w-full truncate rounded-full border px-4 text-[16px] transition-colors", on === x.id ? "border-gold bg-gold/15" : "border-hairline hover:border-gold")}>{x.name}</button>)}</div>}
      {cur && !open && <div key={cur.id} className="hov-two-in mt-6 grid items-start gap-6 sm:grid-cols-[minmax(0,150px)_minmax(0,1fr)]">
        <svg viewBox={`${-w / 2} -4 ${w} ${h}`} role="img" aria-label={t("drawing", { piece: title, mine: cur.name })} className="mx-auto h-56 w-full sm:h-64">
          <path d={A.d} className="fill-gold/25 stroke-gold" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          {B && <path d={B.d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
        </svg>
        <div className="min-w-0">
          {word && <p className="font-display text-[1.45rem] leading-tight text-balance">{t(`word.${word}`)}{len ? ` ${Math.abs(dl) < 1 ? t("lenSame") : t(dl > 0 ? "lenMore" : "lenLess", { n: Math.abs(dl) })}` : ""}</p>}
          <table className="mt-3 w-full text-[16px]"><thead><tr className="text-left text-[14px] text-muted"><td /><th scope="col" className="py-1.5 pr-3 font-normal"><span aria-hidden className="mr-1.5 inline-block h-2.5 w-4 rounded-[2px] border border-gold bg-gold/25" />{t("this")}</th><th scope="col" className="py-1.5 font-normal"><span aria-hidden className="mr-1.5 inline-block w-4 border-t-2 border-dashed border-current align-middle" />{t("yours")}</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.k} className="border-t border-hairline"><th scope="row" className="py-2.5 pr-3 text-left font-normal">{t(`k.${r.k}`)}</th><td className="py-2.5 pr-3 tabular-nums">{r.a}</td><td className="py-2.5 tabular-nums">{r.b ?? "–"}</td></tr>)}</tbody></table>
          <p className="mt-2 text-[14px] text-muted">{t("flat")}</p>
          <div className="mt-3 flex flex-wrap gap-x-6"><button type="button" onClick={() => start(cur)} className={txt}>{t("edit")}</button><button type="button" onClick={() => { const x = list.filter((i) => i.id !== cur.id); keep(x); setOn(x[0]?.id ?? ""); }} className={txt}>{t("remove")}</button>{list.length < MAX && <button type="button" onClick={() => start()} className={txt}>{t("other")}</button>}</div>
        </div>
      </div>}
      {!cur && !open && <button type="button" onClick={() => start()} className="mt-5 inline-flex min-h-13 items-center rounded-full border border-ink px-6 text-[17px] transition-colors hover:bg-ink hover:text-bg">{t("start")}</button>}
      {open && <form onSubmit={save} className="hov-two-in mt-6">
        <label htmlFor={`${id}n`} className="block text-[16px]">{t("name")}<input id={`${id}n`} maxLength={40} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={t("nameHint")} className={box} /></label>
        <p className="mt-5 text-[16px] leading-relaxed text-muted">{t("how")}</p>
        {sheetOn && (sheet ? <SheetMeasure keys={keys} name={(k) => t(`k.${k as Key}`)} onClose={() => setSheet(false)} onDone={(v) => { setBad(false); setF((o) => ({ ...o, v: { ...o.v, ...Object.fromEntries(Object.entries(v).map(([k, n]) => [k, String(n)])) } })); setSheet(false); }} /> : <button type="button" onClick={() => setSheet(true)} className="mt-4 inline-flex min-h-12 items-center rounded-full border border-gold/70 px-5 text-left text-[16px] leading-tight transition-colors hover:bg-gold/12">{tm("open")}</button>)}
        <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">{keys.map((k) => <label key={k} className="block text-[16px]">{t(`k.${k}`)}<span className="relative block"><input inputMode="decimal" value={f.v[k] ?? ""} onChange={(e) => { setBad(false); setF({ ...f, v: { ...f.v, [k]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 5) } }); }} aria-describedby={`${id}${k}`} className={cn(box, "pr-12")} /><span aria-hidden className="absolute top-1/2 right-4 -translate-y-1/2 text-[15px] text-muted">cm</span></span><span id={`${id}${k}`} className="mt-1.5 block text-[14px] leading-snug text-muted">{t(`h.${k}`)}</span></label>)}</div>
        {bad && <p role="alert" className="mt-4 text-[16px]">{t("bad")}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3"><button type="submit" className="inline-flex min-h-13 items-center rounded-full bg-ink px-7 text-[17px] text-bg transition-colors hover:bg-plum">{t("compare")}</button><button type="button" onClick={() => { setOpen(false); if (!on) setOn(list[0]?.id ?? ""); }} className={txt}>{t("cancel")}</button></div>
        <p className="mt-4 text-[14px] text-muted">{t("private")}</p>
      </form>}
    </section>
  );
}
