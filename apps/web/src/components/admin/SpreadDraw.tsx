"use client";
// E6: draw a spread with the finger. The places of the cards are dragged on the cloth; beside it, how it looks on a phone. Arrows move the chosen card too.
import { useRef, useState } from "react";
import { layout } from "@/components/tarot-room/kit";
import { cn } from "@/lib/cn";
import type { SpreadPos } from "@/lib/spreads";
import type { Lang } from "@/lib/tarot";
import { ownSpread, type OwnPos, type OwnSpread, type Shape } from "@/lib/tarot-rooms";
import { btnGhost } from "./ui";

type T = Record<Lang, string>;
const l = (pl: string, en: string, it: string): T => ({ pl, en, it });
const X = {
  lead: l("Przeciągnij karty tam, gdzie mają leżeć. Strzałki na klawiaturze przesuwają wybraną.", "Drag the cards to where they should lie. The arrows of the keyboard move the chosen one.", "Trascina le carte dove devono stare. Le frecce della tastiera spostano quella scelta."), snap: l("Wyrównuj do siatki", "Snap to the grid", "Allinea alla griglia"), turn: l("Połóż w poprzek", "Lay it across", "Mettila di traverso"), up: l("Postaw prosto", "Stand it up", "Mettila dritta"), start: l("Zacznij od kształtu", "Start from a shape", "Parti da una forma"), phone: l("Na telefonie", "On the phone", "Sul telefono"),
  small: l("Na telefonie karty będą bardzo małe: ułóż je w mniejszej liczbie kolumn.", "On the phone the cards will be very small: put them in fewer columns.", "Sul telefono le carte saranno molto piccole: mettile in meno colonne."), over: l("Te karty się zakrywają:", "These cards cover each other:", "Queste carte si coprono:"),
};
const COLS = 8, ROWS = 4.6, RATIO = 2 / 3, STEP = 0.25;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), round = (v: number, s: number) => Math.round(v / s) * s;

export function SpreadDraw({ spread, set, names, L }: { spread: OwnSpread; set: (pos: OwnPos[]) => void; names: Partial<Record<Shape, T>>; L: Lang }) {
  const box = useRef<HTMLDivElement>(null), grab = useRef<{ i: number; dx: number; dy: number } | null>(null), [pick, setPick] = useState(0), [snap, setSnap] = useState(true);
  const at: SpreadPos[] = ownSpread(spread).pos, put = (i: number, x: number, y: number, r?: number) => set(spread.pos.map((p, j) => { const q = at[j]!; const v = j === i ? { x: Math.round(clamp(x, 0.5, COLS - 0.5) * 100) / 100, y: Math.round(clamp(y, 0.5, ROWS - 0.5) * 100) / 100, r } : { x: q.x, y: q.y, r: q.r }; return { name: p.name, hint: p.hint, x: v.x, y: v.y, ...(v.r ? { r: v.r } : {}) }; }));
  const spot = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * COLS, y: ((e.clientY - r.top) / r.height) * ROWS }; };
  const from = (shape: Shape) => { const p = ownSpread({ ...spread, shape }).pos, w = Math.max(...p.map((q) => q.x)), h = Math.max(...p.map((q) => q.y)), k = Math.min(1, (COLS - 1) / Math.max(1, w), (ROWS - 1) / Math.max(1, h)); set(spread.pos.map((q, i) => ({ name: q.name, hint: q.hint, x: Math.round((p[i]!.x * k + (COLS - w * k) / 2) * 100) / 100, y: Math.round((p[i]!.y * k + (ROWS - h * k) / 2) * 100) / 100 }))); };
  const PW = 366, PH = 560, ph = layout(at, PW, PH, RATIO, 150), sel = at[Math.min(pick, at.length - 1)]!, cover = at.flatMap((a, i) => at.slice(i + 1).flatMap((b, j) => (Math.abs(a.x - b.x) < 0.45 && Math.abs(a.y - b.y) < 0.45 && !a.r && !b.r ? [`${i + 1}–${i + j + 2}`] : [])));
  const card = "absolute flex items-center justify-center rounded-[7%/5%] border font-display";
  return (
    <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_200px]">
      <div className="min-w-0">
        <p className="text-[15px] leading-relaxed text-black/65 dark:text-white/65">{X.lead[L]}</p>
        <div ref={box} className="relative mt-3 w-full touch-none overflow-hidden rounded-xl bg-[radial-gradient(90%_90%_at_70%_15%,#5a1c40,#2a1022_70%)] select-none" style={{ aspectRatio: `${COLS * RATIO} / ${ROWS}`, ...(snap ? { backgroundImage: "linear-gradient(rgba(201,164,106,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(201,164,106,.13) 1px,transparent 1px),radial-gradient(90% 90% at 70% 15%,#5a1c40,#2a1022 70%)", backgroundSize: `${100 / (COLS * 2)}% ${100 / (ROWS * 2)}%, ${100 / (COLS * 2)}% ${100 / (ROWS * 2)}%, 100% 100%` } : {}) }}>
          {at.map((p, i) => (
            <button key={i} type="button" aria-label={`${i + 1}. ${p.name[L]}`} aria-pressed={pick === i}
              onPointerDown={(e) => { const s = spot(e); grab.current = { i, dx: p.x - s.x, dy: p.y - s.y }; setPick(i); e.currentTarget.setPointerCapture(e.pointerId); }}
              onPointerMove={(e) => { const g = grab.current; if (!g || g.i !== i) return; const s = spot(e), x = s.x + g.dx, y = s.y + g.dy; put(i, snap ? round(x, STEP) : x, snap ? round(y, STEP) : y, p.r); }}
              onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
              onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); const k = snap ? STEP : 0.05; setPick(i); put(i, p.x + d[0]! * k, p.y + d[1]! * k, p.r); }}
              className={cn(card, "cursor-grab bg-[#3a1730] text-[clamp(1rem,2.6vw,1.6rem)] text-[#F3E9DD] active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0D9A4]", pick === i ? "z-10 border-[#F0D9A4] shadow-[0_10px_30px_-8px_rgba(0,0,0,.8)]" : "border-[#C9A46A]/70")}
              style={{ width: `${(100 / COLS) * 0.92}%`, height: `${(100 / ROWS) * 0.95}%`, left: `${(p.x / COLS) * 100}%`, top: `${(p.y / ROWS) * 100}%`, transform: `translate(-50%,-50%)${p.r ? " rotate(90deg)" : ""}` }}><span style={p.r ? { transform: "rotate(-90deg)" } : undefined}>{i + 1}</span></button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2"><button type="button" onClick={() => put(pick, sel.x, sel.y, sel.r ? undefined : 90)} className={btnGhost}>{Math.min(pick, at.length - 1) + 1}: {X[sel.r ? "up" : "turn"][L]}</button><label className="inline-flex min-h-11 cursor-pointer items-center gap-2 px-2 text-[15px]"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} className="h-5 w-5 accent-[#B08D57]" />{X.snap[L]}</label></div>
        <p className="mt-3 text-[15px] font-medium">{X.start[L]}</p><div className="mt-2 flex flex-wrap gap-2">{(["row", "two", "cross", "arch", "circle"] as const).map((k) => <button key={k} type="button" onClick={() => from(k)} className={btnGhost}>{names[k]?.[L]}</button>)}</div>
        {cover.length > 0 && <p role="status" className="mt-3 text-[15px] text-[#8A5A1E] dark:text-[#E3B975]">{X.over[L]} {cover.join(", ")}</p>}
      </div>
      <figure className="mx-auto w-[180px]"><div className="relative h-[330px] overflow-hidden rounded-[26px] border-[6px] border-[#17151A] bg-[#1c0c17] dark:border-white/25"><div className="absolute top-1/2 left-1/2 origin-center" style={{ width: PW, height: PH, transform: `translate(-50%,-50%) scale(${168 / PW})` }}>{ph.spots.map((s, i) => <span key={i} className={cn(card, "border-[#C9A46A]/70 bg-[#3a1730] text-[22px] text-[#F3E9DD]")} style={{ width: ph.cw, height: ph.ch, left: s.left, top: s.top, transform: s.r ? `rotate(${s.r}deg)` : undefined }}>{i + 1}</span>)}</div></div><figcaption className="mt-2 text-center text-[15px]">{X.phone[L]}</figcaption>{ph.cw < 46 && <p className="mt-1 text-center text-[15px] leading-snug text-[#8A5A1E] dark:text-[#E3B975]">{X.small[L]}</p>}</figure>
    </div>
  );
}
