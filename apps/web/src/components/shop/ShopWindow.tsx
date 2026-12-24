"use client";
// 3D idea 34: the pieces of the week in a shop window with depth and lights that move. Tap a piece: it steps forward and
// opens its card. The window leans with the phone or the mouse (Tilt).
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { Tilt } from "@/components/ui/Tilt";

export type WindowPiece = { slug: string; title: string; price: React.ReactNode; detail: string; image: string | StaticImageData };
// Back row higher (further on the floor) and smaller, the front piece in the middle.
const PLACE = [{ x: -27, z: -120, b: 45 }, { x: 27, z: -120, b: 45 }, { x: -31, z: -30, b: 17 }, { x: 31, z: -30, b: 17 }, { x: 0, z: 40, b: 5 }];

export function ShopWindow({ pieces, labels: t, className }: { pieces: WindowPiece[]; labels: { title: string; lead: string; open: string; close: string }; className?: string }) {
  const list = pieces.slice(0, 5);
  const [on, setOn] = useState<number | null>(null);
  if (list.length < 3) return null;
  const spots = PLACE.slice(PLACE.length - list.length);
  const cur = on === null ? null : list[on]!;
  return (
    <section className={cn("text-[#EDE6DA]", className)} aria-label={t.title}>
      <div className="mb-5 text-ink"><h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] leading-[0.98]">{t.title}</h2><p className="mt-2 max-w-xl text-[15px] leading-relaxed text-muted">{t.lead}</p></div>
      <div className="relative overflow-hidden rounded-t-[26px] border-[10px] border-b-[22px] border-[#17100C] bg-[#1C0E14] shadow-[inset_0_0_0_1px_#8a6a33,0_30px_60px_-30px_rgba(0,0,0,.6)]">
        <Tilt />
        <div className="relative h-[430px] [perspective:900px] sm:h-[540px]">
          {/* The plane itself must not catch taps: the back pieces stand behind it. */}
          <div className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]" style={{ transform: "rotateY(calc(var(--tx, 0) * 7deg)) rotateX(calc(var(--ty, 0) * -3deg))" }}>
            {/* Curtain at the back, wooden floor. */}
            <div aria-hidden className="pointer-events-none absolute inset-[-20%] [transform:translateZ(-260px)] bg-[repeating-linear-gradient(90deg,#3b1522_0_22px,#5a2033_40px,#34111c_70px)]" />
            <div aria-hidden className="pointer-events-none absolute inset-x-[-30%] bottom-0 h-[420px] origin-bottom [transform:rotateX(78deg)] bg-[linear-gradient(#0b0605,transparent_60%),repeating-linear-gradient(90deg,#4a2f1c_0_38px,#3b2415_38px_40px)]" />
            {list.map((p, i) => {
              const s = spots[i]!, act = on === i;
              return (
                <button key={p.slug} type="button" onClick={() => setOn(act ? null : i)} aria-expanded={act} aria-label={p.title}
                  className="pointer-events-auto absolute w-[34%] max-w-[210px] transition-[transform,filter,left,bottom] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] sm:w-[23%]"
                  style={{ transform: `translateX(-50%) translateZ(${act ? 120 : s.z}px)`, left: act ? "50%" : `${50 + s.x}%`, bottom: act ? "31%" : `${s.b}%`, filter: on !== null && !act ? "brightness(.4)" : undefined, zIndex: act ? 20 : i }}>
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-md bg-[#0C0B0D] shadow-[0_24px_40px_-14px_rgba(0,0,0,.9)] ring-1 ring-[#C6A15B]/40"><Image src={p.image} alt="" fill sizes="220px" className="object-cover" /></span>
                  <span aria-hidden className="mx-auto block h-5 w-[3px] bg-[linear-gradient(90deg,#7a5a2a,#f3e2b8,#7a5a2a)]" /><span aria-hidden className="mx-auto block h-2 w-16 rounded-[50%] bg-[linear-gradient(#f3e2b8,#7a5a2a)]" />
                </button>
              );
            })}
          </div>
          {/* Two lights that wander over the window. */}
          <span aria-hidden className="hov-spot pointer-events-none absolute inset-0 mix-blend-soft-light" /><span aria-hidden className="hov-spot hov-spot-b pointer-events-none absolute inset-0 mix-blend-soft-light" />
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(112deg,transparent_38%,rgba(255,255,255,.10)_44%,transparent_50%,transparent_62%,rgba(255,255,255,.06)_66%,transparent_70%)]" />
          {cur && (
            <div className="absolute inset-x-3 bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-black/80 p-4 backdrop-blur motion-safe:animate-[hov-rise_.4s_ease_backwards]">
              <div className="min-w-0"><p className="font-display text-xl leading-tight">{cur.title}</p><p className="mt-0.5 text-xs text-white/65">{cur.detail} · {cur.price}</p></div>
              <div className="flex gap-2"><button type="button" onClick={() => setOn(null)} className="min-h-11 rounded-full border border-white/25 px-4 text-xs">{t.close}</button><Link href={`/shop/${cur.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-[#C6A15B] px-5 text-xs font-medium text-[#17100C]">{t.open}</Link></div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
