"use client";
// Idea 3D n. 10 (approved 21/12): the digits of the birth date fall into place in 3D, then add up step by step until
// the number of destiny (master numbers 11, 22, 33 stay). Still for «reduced motion».
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const sumDigits = (n: number) => String(n).split("").reduce((a, d) => a + Number(d), 0);
const keep = (v: number) => v === 11 || v === 22 || v === 33;
/** The chain of sums the site uses (lib/numerology reduce): 1999 → 28 → 10 → 1, masters kept. */
const chain = (n: number) => { const out: number[] = []; let v = n; while (v > 9 && !keep(v)) { v = sumDigits(v); out.push(v); } return out; };

export function DigitsFall({ date, result, title, replay, className }: { date: string; result: number; title: string; replay?: string; className?: string }) {
  const box = useRef<HTMLElement>(null);
  // The digits fall when the block comes into view (not before, out of sight), and again on «replay».
  const [run, setRun] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setRun((r) => r || 1); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [date]);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // As in lib/numerology: day, month and year each reduced, then their sum reduced → the life path number.
  const red = (n: number) => { const c = chain(n); return c.length ? c[c.length - 1]! : n; };
  // A number of one digit or a master number stands as it is; otherwise its digits and the chain of sums.
  const line = (n: number) => (n <= 9 || keep(n) ? { parts: [n], chain: [] as number[] } : { parts: String(n).split("").map(Number), chain: chain(n) });
  const s3 = red(d) + red(mo) + red(y);
  const steps = [line(d), line(mo), line(y), { parts: [red(d), red(mo), red(y)], chain: [s3, ...chain(s3)] }];
  const last = steps[steps.length - 1]!.chain;
  if (last[last.length - 1] !== result) return null; // never show a sum that disagrees with the page
  let k = 0;
  return (
    <section ref={box} className={cn("relative overflow-hidden rounded-[24px] bg-[#0C0B0D] px-5 py-8 text-[#EDE6DA] sm:px-10", className)} aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{title}</p>
        {replay && <button type="button" onClick={() => setRun((r) => r + 1)} className="h-9 shrink-0 rounded-full border border-white/20 px-4 text-[11px] tracking-[0.14em] uppercase hover:border-[#C6A15B] motion-reduce:hidden">↻ {replay}</button>}
      </div>
      <div key={run} className={cn("mt-6 space-y-5 [perspective:700px]", !run && "motion-safe:invisible")}>
        {steps.map((s, si) => (
          <p key={si} className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-3 font-display leading-none", si === steps.length - 1 ? "border-t border-white/10 pt-5 text-[clamp(1.9rem,6vw,3rem)]" : "text-[clamp(1.3rem,4vw,2rem)]")}>
            {s.parts.map((d, i) => {
              const delay = (k++) * 90;
              return (
                <span key={i} className="flex items-baseline gap-2">
                  {i > 0 && <span className="text-[0.55em] text-white/35">+</span>}
                  <span className="hov-digit-fall inline-block text-[#F3ECE0] [text-shadow:0_0_18px_rgba(198,161,91,.45)]" style={{ animationDelay: `${delay}ms` }}>{d}</span>
                </span>
              );
            })}
            {s.chain.map((v, ci) => (
              <span key={ci} className="flex items-baseline gap-2">
                <span className="text-[0.55em] text-white/35">{ci === 0 ? "=" : "→"}</span>
                <span className={cn("hov-digit-fall inline-block", si === steps.length - 1 && ci === s.chain.length - 1 ? "rounded-full border border-[#C6A15B] px-3 text-[#C6A15B]" : "text-[#E6CB91]")} style={{ animationDelay: `${(k++) * 90 + 150}ms` }}>{v}</span>
              </span>
            ))}
          </p>
        ))}
      </div>
    </section>
  );
}
