"use client";
// 3D idea 41: the notes of the app's diary as a leather book that opens, with pages that really turn (tap, swipe, arrows).
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

export type DiaryPage = { day: string; date: string; title: string; numeral: string; image: string; mood: string; note: string | null };

export function DiaryBook({ pages, labels: t }: { pages: DiaryPage[]; labels: { title: string; open: string; close: string; prev: string; next: string; empty: string; page: string } }) {
  // -1 = closed cover; k = page k in view.
  const [k, setK] = useState(-1);
  const x0 = useRef<number | null>(null);
  const n = pages.length;
  const go = (d: number) => setK((v) => Math.max(-1, Math.min(n - 1, v + d)));
  // Only the pages near the open one are drawn.
  const near = pages.map((p, i) => ({ p, i })).filter(({ i }) => Math.abs(i - Math.max(0, k)) <= 2);
  return (
    <section aria-label={t.title}>
      <div className="mx-auto w-full max-w-[330px] touch-pan-y select-none [perspective:1500px]"
        onPointerDown={(e) => { x0.current = e.clientX; }}
        onPointerUp={(e) => { const x = x0.current; x0.current = null; if (x !== null && Math.abs(e.clientX - x) > 40) go(e.clientX < x ? 1 : -1); }}>
        <div className="relative aspect-[3/4] rounded-r-xl rounded-l-[4px] bg-[#3a1c12] shadow-[0_30px_50px_-20px_rgba(0,0,0,.8)] [transform-style:preserve-3d]">
          {/* The block of pages */}
          <div aria-hidden className="absolute inset-y-1.5 right-1 left-1 rounded-r-lg bg-[repeating-linear-gradient(90deg,#efe4cc_0_2px,#d9caa8_2px_3px)]" />
          {near.map(({ p, i }) => {
            const turned = i < k;
            return (
              <article key={p.day} aria-hidden={i !== k || undefined} className="absolute inset-y-1.5 right-2 left-1 origin-left overflow-hidden rounded-r-lg bg-[#F6EEDC] text-[#33231A] shadow-[inset_18px_0_24px_-16px_rgba(80,50,20,.5)] transition-transform duration-[900ms] ease-[cubic-bezier(.4,.1,.2,1)] [backface-visibility:hidden] motion-reduce:transition-none"
                style={{ transform: turned ? "rotateY(-168deg)" : "rotateY(0deg)", zIndex: 50 - i }}>
                <div className="flex h-full flex-col p-5 pl-7">
                  <p className="text-[11px] text-[#7A5A33]">{p.date}</p>
                  <div className="mt-3 flex items-start gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.image} alt="" draggable={false} className="w-[74px] shrink-0 rotate-[-2deg] rounded-sm shadow-md" />
                    <div className="min-w-0"><p className="font-mono text-[11px] text-[#9A6B2E]">{p.numeral}</p><p className="font-display text-xl leading-tight">{p.title}</p>{p.mood && <p className="mt-1 text-[16px]">{p.mood}</p>}</div>
                  </div>
                  <p className="mt-4 min-h-0 flex-1 overflow-y-auto font-display text-[17px] leading-[1.75rem] whitespace-pre-line italic [background:repeating-linear-gradient(transparent_0_1.7rem,rgba(120,80,40,.22)_1.7rem_1.75rem)]">{p.note || <span className="opacity-40">{t.empty}</span>}</p>
                  <p className="mt-2 text-right text-[11px] text-[#7A5A33]">{t.page.replace("{a}", String(i + 1)).replace("{b}", String(n))}</p>
                </div>
              </article>
            );
          })}
          {/* The leather cover, hinged on the left. */}
          <button type="button" onClick={() => setK((v) => (v < 0 ? 0 : v))} tabIndex={k >= 0 ? -1 : 0} aria-label={t.open} className="absolute inset-0 origin-left rounded-r-xl rounded-l-[4px] text-[#E9CF96] transition-transform duration-[1100ms] ease-[cubic-bezier(.4,.1,.2,1)] [backface-visibility:hidden] motion-reduce:transition-none"
            style={{ transform: k >= 0 ? "rotateY(-172deg)" : "none", zIndex: k >= 0 ? 0 : 80, background: "radial-gradient(circle at 30% 20%, rgba(255,220,180,.18), transparent 45%), repeating-radial-gradient(circle at 60% 40%, #5b2c1c 0 2px, #532817 2px 5px)" }}>
            <span aria-hidden className="absolute inset-y-0 left-0 w-5 bg-[linear-gradient(90deg,#2a120a,#6b3a26_60%,transparent)]" />
            <span aria-hidden className="absolute inset-4 left-8 rounded-lg border border-[#C6A15B]/70 shadow-[inset_0_0_0_4px_#4a2214,inset_0_0_0_5px_rgba(198,161,91,.45)]" />
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-3 pl-5"><span className="font-display text-6xl">♀</span><span className="font-display text-2xl">{t.title}</span><span className="text-xs text-[#E9CF96]/75">{t.open}</span></span>
          </button>
        </div>
      </div>
      <div className={cn("mt-5 flex items-center justify-center gap-3 transition-opacity", k < 0 && "pointer-events-none opacity-0")}>
        <button type="button" onClick={() => go(-1)} aria-label={t.prev} className="grid h-11 w-11 place-items-center rounded-full border border-white/20">←</button>
        <button type="button" onClick={() => setK(-1)} className="min-h-11 rounded-full border border-white/20 px-5 text-xs">{t.close}</button>
        <button type="button" onClick={() => go(1)} disabled={k >= n - 1} aria-label={t.next} className="grid h-11 w-11 place-items-center rounded-full border border-white/20 disabled:opacity-30">→</button>
      </div>
    </section>
  );
}
