"use client";
// 3D idea 13 (approved 22/12): the week that comes as a carousel of seven days. Each day has the planet that rules it, the Moon of
// that day and what happens in the sky. Swipe, arrows or a tap; plain CSS 3D, so it works everywhere.
import { useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";
import { MoonGlyph } from "./MoonGlyph";

export type RingDay = { iso: string; week: string; date: string; planet: string; glyph: string; colour: string; tip: string; angle: number; moon: string; sign: Sign; events: string[] };

export function WeekRing({ days, labels: t }: { days: RingDay[]; labels: { prev: string; next: string; label: string } }) {
  // The turn is a plain counter, so the ring always takes the short way round.
  const [turn, setTurn] = useState(0);
  const [pull, setPull] = useState(0);
  const from = useRef<number | null>(null);
  const moved = useRef(false);
  const n = days.length, step = 360 / n;
  const cur = ((turn % n) + n) % n;
  const go = (i: number) => { let d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; setTurn((x) => x + d); };
  const end = () => { if (from.current === null) return; from.current = null; if (Math.abs(pull) > 40) setTurn((x) => x - Math.sign(pull) * Math.max(1, Math.round(Math.abs(pull) / 150))); setPull(0); };
  return (
    <div role="group" aria-roledescription="carousel" aria-label={t.label} className="hov-bleed mt-10 [--card:min(64vw,250px)] md:[--card:270px]">
      <div
        className="relative h-[372px] cursor-grab touch-pan-y overflow-hidden select-none [perspective:1100px] active:cursor-grabbing"
        onPointerDown={(e) => { from.current = e.clientX; moved.current = false; }}
        onPointerMove={(e) => { if (from.current === null) return; const d = e.clientX - from.current; if (Math.abs(d) > 6 && !moved.current) { moved.current = true; e.currentTarget.setPointerCapture(e.pointerId); } if (moved.current) setPull(d); }}
        onPointerUp={end} onPointerCancel={end}
      >
        <div className={cn("absolute top-3 left-1/2 h-[340px] w-[var(--card)] -translate-x-1/2 [transform-style:preserve-3d]", from.current === null && "transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none")} style={{ transform: `translateX(-50%) translateZ(calc(var(--card) * -1.16)) rotateY(${-turn * step + pull * 0.22}deg)`, translate: "none" }}>
          {days.map((d, i) => (
            <button
              key={d.iso} type="button" aria-label={`${d.week} ${d.date}, ${d.planet}`} aria-current={i === cur} tabIndex={i === cur ? 0 : -1}
              onClick={() => { if (!moved.current) go(i); }}
              className={cn("absolute inset-0 flex flex-col items-start overflow-hidden rounded-3xl border p-5 text-left text-[#EDE6DA] transition-[opacity,border-color] duration-500 [backface-visibility:hidden]", i === cur ? "border-[#C9A46A]" : "border-white/15 opacity-45")}
              style={{ transform: `rotateY(${i * step}deg) translateZ(calc(var(--card) * 1.16))`, background: `radial-gradient(120% 80% at 100% 0%, ${d.colour}77, transparent 62%), #14121B` }}
            >
              <span aria-hidden className="absolute -top-3 right-3 font-display text-[7rem] leading-none text-white/15">{d.glyph}{"\uFE0E"}</span>
              <span className="relative font-display text-2xl leading-tight first-letter:uppercase">{d.week}</span>
              <span className="relative text-[13px] text-white/65">{d.date} · {d.planet}</span>
              <span className="relative mt-4 text-[14px] leading-relaxed text-white/90">{d.tip}</span>
              <span className="relative mt-auto flex w-full items-center gap-3 border-t border-white/15 pt-3 text-[13px]"><MoonGlyph angle={d.angle} className="h-7 w-7 shrink-0" /><span className="flex items-center gap-1.5"><Icon name={ZODIAC_ICONS[d.sign]} className="h-3.5 w-3.5 text-[#C9A46A]" /> {d.moon}</span></span>
              {d.events.length > 0 && <span className="relative mt-2 text-[13px] leading-snug text-[#E3C27E]">{d.events.join(" · ")}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2">
        <button type="button" onClick={() => setTurn((x) => x - 1)} aria-label={t.prev} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]">←</button>
        <div className="flex">{days.map((d, i) => <button key={d.iso} type="button" onClick={() => go(i)} aria-label={`${d.week} ${d.date}`} aria-current={i === cur} className="grid h-11 w-6 place-items-center"><span className={cn("h-2 w-2 rounded-full transition", i === cur ? "scale-125 bg-[#C9A46A]" : "bg-white/30")} /></button>)}</div>
        <button type="button" onClick={() => setTurn((x) => x + 1)} aria-label={t.next} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]">→</button>
      </div>
    </div>
  );
}
