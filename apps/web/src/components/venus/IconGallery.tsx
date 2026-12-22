"use client";
// 3D idea 27 (22/12): the 24 style icons as gold frames on a gallery wall. Swipe or use the arrows; the frame in front opens and
// shows the story. The frames hold the emblem of the sign, never the photo of a real person.
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import type { Sign } from "@hov/astro/zodiac";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type Framed = { k: string; name: string; role: string; style: string; born: string; venus: Sign; label: string; img?: string | StaticImageData; colour: string };

export function IconGallery({ list, labels: t }: { list: Framed[]; labels: { label: string; prev: string; next: string } }) {
  const [i, setI] = useState(0);
  const x0 = useRef<number | null>(null);
  const n = list.length, go = (d: number) => setI((v) => (v + d + n) % n);
  const cur = list[i]!;
  return (
    <section aria-roledescription="carousel" aria-label={t.label} className="overflow-hidden rounded-[28px] bg-[linear-gradient(#2B1B22_0_66%,#120B0E_66%)] text-[#EDE6DA]">
      <div
        className="relative h-[370px] cursor-grab touch-pan-y select-none [perspective:900px] active:cursor-grabbing md:h-[430px]"
        onPointerDown={(e) => { x0.current = e.clientX; }}
        onPointerUp={(e) => { if (x0.current === null) return; const d = e.clientX - x0.current; x0.current = null; if (Math.abs(d) > 40) go(-Math.sign(d) * Math.max(1, Math.round(Math.abs(d) / 170))); }}
        onPointerCancel={() => { x0.current = null; }}
      >
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(38%_60%_at_50%_36%,rgba(255,226,170,.28),transparent)]" />
        {list.map((f, j) => {
          let d = j - i; if (d > n / 2) d -= n; if (d < -n / 2) d += n;
          if (Math.abs(d) > 4) return null;
          const s = Math.sign(d), a = Math.abs(d);
          return (
            <button
              key={f.k} type="button" tabIndex={d ? -1 : 0} aria-label={f.name} aria-current={!d} onClick={() => { if (d) setI(j); }}
              className="absolute top-[34px] left-1/2 -ml-[100px] block h-[270px] w-[200px] transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none md:top-[44px] md:-ml-[120px] md:h-[310px] md:w-[240px]"
              style={{ transform: d ? `translateX(${s * (130 + a * 88)}px) translateZ(${-120 - a * 70}px) rotateY(${-s * 52}deg)` : "translateZ(40px)", opacity: a > 3 ? 0 : 1 - a * 0.16, zIndex: 9 - a }}
            >
              <span className="absolute inset-0 rounded-md bg-[linear-gradient(135deg,#F2D793,#8E6428_35%,#E9C77C_55%,#7A5220)] p-3 shadow-[0_24px_50px_rgba(0,0,0,.55)]">
                <span className="relative flex h-full w-full flex-col items-center overflow-hidden rounded-[3px] shadow-[inset_0_0_24px_rgba(0,0,0,.7)]" style={{ background: `radial-gradient(circle at 50% 38%, ${f.colour}, #100B12 78%)` }}>
                  <span className="relative mt-5 block aspect-square w-[72%]">{f.img ? <Image src={f.img} alt="" fill sizes="180px" className="rounded-full object-cover" /> : <Icon name={ZODIAC_ICONS[f.venus]} className="h-full w-full p-8 text-[#E3C27E]" />}</span>
                  <span className="mt-auto mb-4 px-2 text-center font-display text-lg leading-tight md:text-xl">{f.name}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-center gap-3 pb-1">
        <button type="button" onClick={() => go(-1)} aria-label={t.prev} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]">←</button>
        <span className="min-w-16 text-center font-mono text-[13px] text-white/70">{i + 1} / {n}</span>
        <button type="button" onClick={() => go(1)} aria-label={t.next} className="grid h-11 w-11 place-items-center rounded-full border border-white/25 hover:border-[#C9A46A]">→</button>
      </div>
      <div aria-live="polite" className="mx-auto min-h-[15rem] max-w-2xl px-6 pt-4 pb-8 text-center md:min-h-[12rem]">
        <p className="font-display text-3xl leading-tight text-[#F1D9A3]">{cur.name}</p>
        <p className="mt-1 text-[14px] text-white/70">{cur.role} · {cur.born}</p>
        <p className="mt-3 text-[15px] leading-relaxed">{cur.style}</p>
        <Link href={`/venus/${cur.venus}`} className={cn("mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-5 text-[14px] hover:border-[#C9A46A]")}><Icon name={ZODIAC_ICONS[cur.venus]} className="h-4 w-4 text-[#E3C27E]" /> {cur.label} →</Link>
      </div>
    </section>
  );
}
