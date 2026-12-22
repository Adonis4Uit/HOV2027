"use client";
// 3D idea 46 (22/12): the readings and reports of the past as letters in a box. Pick one: it comes out, opens and takes you to it.
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type Letter = { id: string; title: string; date: string; href: string };
const PAPER = ["#F3E7CF", "#EAD9C2", "#F0DDD8", "#E3E1D2", "#E6DCEB"];

export function MemoryBox({ letters, labels: t }: { letters: Letter[]; labels: { title: string; lead: string; open: string; back: string } }) {
  const [sel, setSel] = useState<string | null>(null);
  const list = letters.slice(0, 9), cur = list.find((l) => l.id === sel);
  return (
    <section className="mb-10 overflow-hidden rounded-3xl bg-[radial-gradient(80%_80%_at_50%_10%,#3A2A22,#120C0A)] text-[#EDE6DA]">
      <div className="px-6 pt-7 text-center"><h2 className="font-display text-3xl leading-tight">{t.title}</h2><p className="mx-auto mt-2 max-w-md text-[14px] text-white/70">{t.lead}</p></div>
      <div className="relative mx-auto h-[330px] max-w-[520px] [perspective:1100px]">
        {list.map((l, i) => {
          const on = l.id === sel, k = i - (list.length - 1) / 2;
          return (
            <button
              key={l.id} type="button" aria-expanded={on} onClick={() => setSel(on ? null : l.id)} aria-label={`${l.title}, ${l.date}`}
              className="absolute top-[112px] left-1/2 -ml-[105px] h-[132px] w-[210px] rounded-md text-left text-[#3A2418] shadow-[0_-3px_14px_rgba(0,0,0,.35)] transition-transform duration-700 ease-[cubic-bezier(.2,.9,.2,1)] hover:brightness-105 motion-reduce:transition-none"
              style={{ background: PAPER[i % PAPER.length], zIndex: on ? 30 : 10 - Math.abs(Math.round(k)) + i, transform: on ? "translate3d(0,-86px,120px) rotateX(-4deg)" : `translate3d(${k * 24}px,${-i * 5 + (sel ? 22 : 0)}px,${-i * 14}px) rotateZ(${k * 2.4}deg) rotateX(-12deg)` }}
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 origin-top transition-transform duration-500 [clip-path:polygon(0_0,100%_0,50%_100%)]" style={{ background: "rgba(90,50,30,.2)", transform: on ? "rotateX(150deg)" : "none" }} />
              <span aria-hidden className={cn("absolute top-1/2 left-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#7A2338] text-[15px] text-[#F3DDB0] transition-opacity", on && "opacity-0")}>♀{"\uFE0E"}</span>
              <span className={cn("absolute inset-x-3 bottom-2 block transition-opacity", on ? "opacity-100" : "opacity-80")}><b className="block truncate text-[13px] font-medium">{l.title}</b><span className="block text-[12px] opacity-70">{l.date}</span></span>
            </button>
          );
        })}
        {/* The front of the box, over the letters. */}
        <span aria-hidden className="pointer-events-none absolute bottom-0 left-1/2 z-20 block h-[108px] w-[330px] max-w-[92%] -translate-x-1/2 rounded-b-xl border-t-4 border-[#C9A46A] bg-[linear-gradient(#6B3F27,#3C2012)] shadow-[0_24px_40px_rgba(0,0,0,.5)]"><span className="absolute top-1/2 left-1/2 h-9 w-12 -translate-x-1/2 -translate-y-1/2 rounded-md border-2 border-[#C9A46A] bg-[#2A150B]" /></span>
      </div>
      <div aria-live="polite" className="flex min-h-[92px] flex-wrap items-center justify-center gap-3 px-5 py-5 text-center">
        {cur && <><Link href={cur.href} className="inline-flex min-h-12 items-center rounded-full bg-[#C9A46A] px-6 text-[14px] text-[#1A0F0A]">{t.open}: {cur.title}</Link><button type="button" onClick={() => setSel(null)} className="min-h-12 rounded-full border border-white/25 px-5 text-[14px]">{t.back}</button></>}
      </div>
    </section>
  );
}
