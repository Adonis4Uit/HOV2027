"use client";
/**
 * H38 (N102): measuring a garment from a photo with a sheet of A4 paper lying on it. The four corners of the sheet give the scale and take away the perspective;
 * then two points for every measure. Everything happens in the browser: the photo never leaves the device.
 */
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PhotoButtons } from "@/components/ui/PhotoButtons";
import { cn } from "@/lib/cn";
import { track } from "@/lib/track";

type P = { x: number; y: number };
/** The perspective that takes the four corners on the photo to a sheet of w × h centimetres. */
function sheetMap(c: P[], w: number, h: number): ((p: P) => P) | null {
  const to = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], m: number[][] = [];
  c.forEach((p, i) => { const t = to[i]!; m.push([p.x, p.y, 1, 0, 0, 0, -p.x * t.x, -p.y * t.x, t.x], [0, 0, 0, p.x, p.y, 1, -p.x * t.y, -p.y * t.y, t.y]); });
  for (let i = 0; i < 8; i++) { let b = i; for (let r = i + 1; r < 8; r++) if (Math.abs(m[r]![i]!) > Math.abs(m[b]![i]!)) b = r; [m[i], m[b]] = [m[b]!, m[i]!]; const d = m[i]![i]!; if (Math.abs(d) < 1e-12) return null; for (let k = i; k < 9; k++) m[i]![k]! /= d; for (let r = 0; r < 8; r++) if (r !== i) { const f = m[r]![i]!; for (let k = i; k < 9; k++) m[r]![k]! -= f * m[i]![k]!; } }
  const v = m.map((r) => r[8]!); return (p) => { const z = v[6]! * p.x + v[7]! * p.y + 1; return { x: (v[0]! * p.x + v[1]! * p.y + v[2]!) / z, y: (v[3]! * p.x + v[4]! * p.y + v[5]!) / z }; };
}
const far = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

export function SheetMeasure<K extends string>({ keys, name, onDone, onClose }: { keys: readonly K[]; name: (k: K) => string; onDone: (v: Partial<Record<K, number>>) => void; onClose: () => void }) {
  const t = useTranslations("SheetMeasure"), [pic, setPic] = useState<{ url: string; w: number; h: number } | null>(null), [step, setStep] = useState<"sheet" | "points">("sheet"), [c, setC] = useState<P[]>([]), [turn, setTurn] = useState(false), [cur, setCur] = useState<K>(keys[0]!), [pts, setPts] = useState<Partial<Record<K, [P, P]>>>({}), [hold, setHold] = useState<{ i: number; p: P } | null>(null), box = useRef<HTMLDivElement>(null), [bad, setBad] = useState(false);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);
  const load = (f: File[]) => { const x = f[0]; if (!x) return; const url = URL.createObjectURL(x), im = new Image(); im.onload = () => { const w = 1000, h = Math.round((im.naturalHeight / im.naturalWidth) * 1000); setPic({ url, w, h }); setC([{ x: w * 0.36, y: h * 0.38 }, { x: w * 0.6, y: h * 0.38 }, { x: w * 0.6, y: h * 0.66 }, { x: w * 0.36, y: h * 0.66 }]); setPts({}); setStep("sheet"); setBad(false); }; im.onerror = () => setBad(true); im.src = url; track("sheet.photo"); };
  // Which side is the long one is read from the photo; it can be turned by hand.
  const wide = useMemo(() => c.length === 4 && far(c[0]!, c[1]!) + far(c[3]!, c[2]!) > far(c[0]!, c[3]!) + far(c[1]!, c[2]!), [c]), land = wide !== turn, map = useMemo(() => (c.length === 4 ? sheetMap(c, land ? 29.7 : 21, land ? 21 : 29.7) : null), [c, land]);
  const cm = (k: K) => { const a = pts[k]; if (!a || !map) return null; const d = far(map(a[0]), map(a[1])); return Number.isFinite(d) && d > 1 && d < 400 ? Math.round(d * 2) / 2 : null; }, some = keys.filter((k) => cm(k) !== null);
  const at = useCallback((e: React.PointerEvent): P => { const r = box.current!.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * pic!.w, y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) * pic!.h }; }, [pic]);
  const open = (k: K) => { setCur(k); if (!pts[k] && pic) { const n = keys.indexOf(k), y = pic.h * (0.2 + 0.09 * n); setPts({ ...pts, [k]: k === "length" || k === "sleeve" ? [{ x: pic.w * 0.5, y: pic.h * 0.14 }, { x: pic.w * 0.5, y: pic.h * 0.86 }] : [{ x: pic.w * 0.28, y }, { x: pic.w * 0.72, y }] }); } };
  const list = step === "sheet" ? c : (pts[cur] ?? []), put = (i: number, p: P) => { if (step === "sheet") setC((o) => o.map((x, j) => (j === i ? p : x))); else setPts((o) => { const a = o[cur]; return a ? { ...o, [cur]: a.map((x, j) => (j === i ? p : x)) as [P, P] } : o; }); };
  const down = (e: React.PointerEvent) => { if (!list.length) return; const p = at(e), i = list.reduce((b, x, j) => (far(x, p) < far(list[b]!, p) ? j : b), 0); e.currentTarget.setPointerCapture(e.pointerId); const q = far(list[i]!, p) < pic!.w * 0.12 ? list[i]! : p; setHold({ i, p: q }); put(i, q); start.current = { p, q }; };
  const start = useRef<{ p: P; q: P } | null>(null), move = (e: React.PointerEvent) => { if (!hold || !start.current) return; const p = at(e), q = { x: Math.min(pic!.w, Math.max(0, start.current.q.x + p.x - start.current.p.x)), y: Math.min(pic!.h, Math.max(0, start.current.q.y + p.y - start.current.p.y)) }; setHold({ i: hold.i, p: q }); put(hold.i, q); };
  const nudge = (i: number) => (e: React.KeyboardEvent) => { const d = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (!d) return; e.preventDefault(); const p = list[i]!; put(i, { x: p.x + d[0]!, y: p.y + d[1]! }); };
  const btn = "inline-flex min-h-12 items-center rounded-full border border-hairline px-5 text-[16px] transition-colors hover:border-gold", main = "inline-flex min-h-12 items-center rounded-full bg-ink px-6 text-[16px] text-bg transition-colors hover:bg-plum disabled:opacity-40";
  return (
    <div className="hov-two-in mt-5 rounded-[22px] border border-gold/50 bg-gold/8 p-4 sm:p-6">
      <h3 className="font-display text-[1.45rem] leading-tight">{t("title")}</h3>
      {!pic ? <><ol className="mt-3 list-decimal space-y-1.5 pl-5 text-[16.5px] leading-relaxed">{(t.raw("how") as string[]).map((x) => <li key={x}>{x}</li>)}</ol><div className="mt-5"><PhotoButtons onFiles={load} /></div>{bad && <p role="alert" className="mt-3 text-[16px]">{t("bad")}</p>}</> : <>
        <p className="mt-2 text-[16.5px] leading-relaxed">{step === "sheet" ? t("corners") : pts[cur] ? t("points", { k: name(cur) }) : t("choose")}</p>
        {step === "points" && <div role="group" aria-label={t("choose")} className="mt-3 flex flex-wrap gap-2">{keys.map((k) => { const v = cm(k); return <button key={k} type="button" aria-pressed={cur === k && !!pts[k]} onClick={() => open(k)} className={cn("min-h-11 rounded-full border px-4 text-[16px]", cur === k && pts[k] ? "border-gold bg-gold/20" : "border-hairline hover:border-gold")}>{name(k)}{v !== null && <span className="ml-2 tabular-nums">{v} cm</span>}</button>; })}</div>}
        <div ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={() => setHold(null)} onPointerCancel={() => setHold(null)} style={{ aspectRatio: `${pic.w} / ${pic.h}` }} className="relative mt-4 mx-auto w-full max-w-[34rem] cursor-crosshair touch-none overflow-hidden rounded-[16px] bg-black/10 select-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pic.url} alt={t("alt")} draggable={false} className="h-full w-full" />
          <svg viewBox={`0 0 ${pic.w} ${pic.h}`} className="absolute inset-0 h-full w-full" fill="none"><polygon points={c.map((p) => `${p.x},${p.y}`).join(" ")} fill={step === "sheet" ? "rgba(201,164,106,.22)" : "none"} stroke="#C9A46A" strokeWidth={step === "sheet" ? 4 : 2} strokeDasharray={step === "sheet" ? undefined : "10 8"} />
            {step === "points" && keys.map((k) => { const a = pts[k]; return a && <g key={k} opacity={k === cur ? 1 : 0.45}><line x1={a[0].x} y1={a[0].y} x2={a[1].x} y2={a[1].y} stroke="#fff" strokeWidth="9" /><line x1={a[0].x} y1={a[0].y} x2={a[1].x} y2={a[1].y} stroke="#6E2340" strokeWidth="4.500" /></g>; })}</svg>
          {list.map((p, i) => <button key={i} type="button" aria-label={t("point", { n: i + 1 })} onKeyDown={nudge(i)} style={{ left: `${(p.x / pic.w) * 100}%`, top: `${(p.y / pic.h) * 100}%` }} className="absolute grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white"><span className={cn("block rounded-full border-[3px] border-white shadow-[0_0_0_1.5px_rgba(0,0,0,.55)]", hold?.i === i ? "h-3 w-3" : "h-5 w-5 bg-[#6E2340]/70")} /></button>)}
          {/* What is under the finger, larger. */}
          {hold && <span aria-hidden className={cn("pointer-events-none absolute top-2 block h-28 w-28 overflow-hidden rounded-full border-[3px] border-white shadow-lg", hold.p.x < pic.w / 2 ? "right-2" : "left-2")} style={{ backgroundImage: `url(${pic.url})`, backgroundSize: `${box.current!.clientWidth * 3}px auto`, backgroundPosition: `${56 - (hold.p.x / pic.w) * box.current!.clientWidth * 3}px ${56 - (hold.p.y / pic.h) * box.current!.clientHeight * 3}px` }}><span className="absolute top-1/2 left-0 h-px w-full bg-white mix-blend-difference" /><span className="absolute top-0 left-1/2 h-full w-px bg-white mix-blend-difference" /></span>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">{step === "sheet" ? <><button type="button" onClick={() => { setStep("points"); open(cur); }} disabled={!map} className={main}>{t("next")}</button><button type="button" onClick={() => setTurn(!turn)} className={btn}>{t(land ? "land" : "port")}</button></> : <><button type="button" disabled={!some.length} onClick={() => { track("sheet.done"); onDone(Object.fromEntries(some.map((k) => [k, cm(k)])) as Partial<Record<K, number>>); }} className={main}>{t("use")}</button><button type="button" onClick={() => setStep("sheet")} className={btn}>{t("back")}</button></>}<button type="button" onClick={() => setPic(null)} className="min-h-11 text-[16px] underline underline-offset-4">{t("other")}</button></div>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">{t("note")}</p></>}
      <button type="button" onClick={onClose} className="mt-3 min-h-11 text-[16px] underline underline-offset-4">{t("close")}</button>
    </div>
  );
}
