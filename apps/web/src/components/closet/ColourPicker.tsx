"use client";
// Every colour, to choose with a finger (owner, 24/12/2026): a field of tones with a band of hues, the code to type, and the pipette on the photo of the piece.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type HSV = [h: number, s: number, v: number];
const HEX = /^#[0-9a-f]{6}$/i;
export function toHsv(hex: string): HSV {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number], max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, max ? d / max : 0, max];
}
export function toHex([h, s, v]: HSV): string {
  const f = (n: number) => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, "0"); };
  return `#${f(5)}${f(3)}${f(1)}`;
}
const clamp = (x: number) => Math.min(1, Math.max(0, x));
type Labels = { all: string; photo: string; photoHint: string; field: string; hue: string; code: string; use: string; keep: string; kept: string };

export function ColourPicker({ start, photo, name, labels, onUse, onKeep, isKept, full }: { start: string; /** The picture of the piece, to take a colour from it. */ photo: string | null; /** The nearest colour name. */ name: (hex: string) => string; labels: Labels; onUse: (hex: string) => void; onKeep: (hex: string) => void; isKept: (hex: string) => boolean; /** No room for another colour. */ full: boolean }) {
  const [c, setC] = useState<HSV>(() => toHsv(HEX.test(start) ? start : "#7a1e4e")), [code, setCode] = useState(""), [tab, setTab] = useState<"all" | "photo">("all"), [bad, setBad] = useState(false), [at, setAt] = useState<[number, number] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), hex = toHex(c), [h, s, v] = c;
  useEffect(() => { setCode(hex); }, [hex]);
  useEffect(() => { setBad(false); setTab("all"); setAt(null); }, [photo]);
  useEffect(() => {
    const el = canvas.current;
    if (tab !== "photo" || !photo || !el) return;
    const img = new Image(); let live = true;
    if (/^https:/.test(photo)) img.crossOrigin = "anonymous";
    img.onload = () => { if (!live) return; const k = Math.min(1, 640 / Math.max(img.width, img.height)); el.width = Math.round(img.width * k); el.height = Math.round(img.height * k); el.getContext("2d", { willReadFrequently: true })!.drawImage(img, 0, 0, el.width, el.height); };
    img.onerror = () => { if (live) { setBad(true); setTab("all"); } };
    img.src = photo;
    return () => { live = false; };
  }, [tab, photo]);
  const field = (e: React.PointerEvent<HTMLElement>) => { if (e.type === "pointermove" && !e.currentTarget.hasPointerCapture(e.pointerId)) return; if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(); setC([h, clamp((e.clientX - r.left) / r.width), 1 - clamp((e.clientY - r.top) / r.height)]); };
  const keys = (e: React.KeyboardEvent) => { const d = ({ ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, 0.04], ArrowDown: [0, -0.04] } as Record<string, [number, number]>)[e.key]; if (!d) return; e.preventDefault(); setC([h, clamp(s + d[0]), clamp(v + d[1])]); };
  const pip = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const el = e.currentTarget; if (e.type === "pointermove" && !el.hasPointerCapture(e.pointerId)) return; if (e.type === "pointerdown") el.setPointerCapture(e.pointerId);
    const r = el.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), y = clamp((e.clientY - r.top) / r.height); setAt([x, y]);
    try {
      // The mean of a small square: a thread or a speck does not decide the colour.
      const { data } = el.getContext("2d", { willReadFrequently: true })!.getImageData(Math.max(0, Math.min(el.width - 5, Math.round(x * el.width) - 2)), Math.max(0, Math.min(el.height - 5, Math.round(y * el.height) - 2)), 5, 5), sum = [0, 0, 0];
      for (let i = 0; i < data.length; i += 4) for (let j = 0; j < 3; j++) sum[j]! += data[i + j]!;
      setC(toHsv(`#${sum.map((t) => Math.round(t / (data.length / 4)).toString(16).padStart(2, "0")).join("")}`));
    } catch { setBad(true); setTab("all"); }
  };
  const chip = (on: boolean) => cn("min-h-11 rounded-full border px-4 text-[15px] transition-colors", on ? "border-gold bg-gold/15" : "border-current/20 hover:border-gold");
  return (
    <div className="mt-3 rounded-2xl border border-current/15 p-4">
      {photo && !bad && <div className="mb-4 flex flex-wrap gap-2"><button type="button" aria-pressed={tab === "all"} onClick={() => setTab("all")} className={chip(tab === "all")}>{labels.all}</button><button type="button" aria-pressed={tab === "photo"} onClick={() => setTab("photo")} className={chip(tab === "photo")}>{labels.photo}</button></div>}
      {tab === "all" ? (
        <>
          <div role="slider" tabIndex={0} aria-label={labels.field} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} aria-valuetext={`${name(hex)} ${hex}`} onPointerDown={field} onPointerMove={field} onKeyDown={keys} className="relative h-52 cursor-crosshair touch-none overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-gold sm:h-60" style={{ background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(${h} 100% 50%)` }}>
            <span aria-hidden className="pointer-events-none absolute h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,.45),0_2px_8px_rgba(0,0,0,.4)]" style={{ left: `clamp(14px,${s * 100}%,calc(100% - 14px))`, top: `clamp(14px,${(1 - v) * 100}%,calc(100% - 14px))`, background: hex }} />
          </div>
          <input type="range" min={0} max={359} value={Math.round(h)} aria-label={labels.hue} onChange={(e) => setC([Number(e.target.value), s < 0.04 ? 0.7 : s, v < 0.04 ? 0.7 : v])} className="hov-hue mt-4 h-11 w-full cursor-pointer" />
        </>
      ) : (
        <div>
          <p className="mb-3 text-[14px] leading-snug opacity-70">{labels.photoHint}</p>
          <span className="relative inline-block max-w-full overflow-hidden rounded-xl"><canvas ref={canvas} onPointerDown={pip} onPointerMove={pip} className="block h-auto max-h-80 max-w-full cursor-crosshair touch-none" />{at && <span aria-hidden className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,.45),0_2px_10px_rgba(0,0,0,.45)]" style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%`, background: hex }} />}</span>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span aria-hidden className="h-12 w-12 shrink-0 rounded-full border border-current/20" style={{ background: hex }} />
        <span aria-live="polite" className="min-w-0 flex-1 text-[15px]">{name(hex)}</span>
        <input value={code} aria-label={labels.code} spellCheck={false} maxLength={7} onChange={(e) => { const x = e.target.value.trim(); setCode(x); const y = x.startsWith("#") ? x : `#${x}`; if (HEX.test(y)) setC(toHsv(y.toLowerCase())); }} className="h-12 w-28 rounded-xl border border-current/20 bg-transparent px-3 font-mono text-[15px] uppercase outline-none focus:border-gold" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2.5">
        <button type="button" disabled={full} onClick={() => onUse(hex)} className="min-h-12 rounded-full bg-[#7A1E4E] px-6 text-[15px] text-white disabled:opacity-40">{labels.use}</button>
        <button type="button" disabled={isKept(hex)} onClick={() => onKeep(hex)} className="min-h-12 rounded-full border border-current/25 px-5 text-[15px] hover:border-gold disabled:opacity-60">{isKept(hex) ? labels.kept : labels.keep}</button>
      </div>
    </div>
  );
}
