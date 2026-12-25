"use client";
// Idea 3D n. 5 (approved 21/12): the twelve Venus signs on a ring of glass and gold, turned with the finger, the mouse,
// the arrows or the keyboard; a quick swipe carries it on by its own momentum (22/12). The sign in front shows its colours, fabrics, signature piece and pieces of the shop.
// The page still scrolls up and down with a finger (touch-action pan-y); still for «reduced motion».
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export type RingSign = {
  sign: string; name: string; archetype: string; fabrics: string; signature: string;
  palette: readonly string[]; emblem?: string | StaticImageData | null;
  pieces: { slug: string; title: string; image?: string | StaticImageData | null }[];
};

export function ZodiacRing({ items, labels, className }: { items: RingSign[]; labels: { title: string; lead: string; prev: string; next: string; colours: string; fabrics: string; signature: string; pieces: string; open: string; hint: string }; className?: string }) {
  const n = items.length;
  const step = 360 / n;
  const [angle, setAngle] = useState(0);
  const [anim, setAnim] = useState(true);
  const drag = useRef<{ x: number; a: number; moved: boolean; lx: number; lt: number; v: number } | null>(null);
  /** True just after a drag, so that letting go over a card does not also choose it. */
  const dragged = useRef(false);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // The ring opens from the centre when it comes into view.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setReady(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const release = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    dragged.current = d.moved;
    setAnim(true);
    // A quick swipe carries the ring on by its own momentum, then it settles on a sign.
    if (d.moved) setAngle((a) => Math.round((a + Math.max(-150, Math.min(150, d.v * 260))) / step) * step);
  };
  const front = ((Math.round(-angle / step) % n) + n) % n;
  const cur = items[front]!;
  const go = (d: number) => { setAnim(true); setAngle((a) => Math.round(a / step) * step - d * step); };

  return (
    <section className={cn("relative overflow-hidden rounded-[28px] bg-[#0C0B0D] px-4 py-10 text-[#EDE6DA] sm:px-8", className)} aria-label={labels.title}>
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-60" style={{ background: `radial-gradient(60% 50% at 50% 35%, ${cur.palette[0]}33, transparent 70%)` }} />
      <div className="relative text-center">
        <p className="text-[11px] tracking-[0.24em] text-[#C6A15B] uppercase">{labels.title}</p>
        <p className="mx-auto mt-2 max-w-xl font-display text-xl leading-snug text-white/85 sm:text-2xl">{labels.lead}</p>
      </div>
      <div
        ref={box}
        className="relative mx-auto mt-8 h-[230px] w-full touch-pan-y select-none [perspective:1100px] sm:h-[270px]"
        tabIndex={0}
        role="listbox"
        aria-label={labels.title}
        aria-activedescendant={`ring-${cur.sign}`}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
        onPointerDown={(e) => { dragged.current = false; drag.current = { x: e.clientX, a: angle, moved: false, lx: e.clientX, lt: e.timeStamp, v: 0 }; }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || (!d.moved && Math.abs(e.clientX - d.x) < 6)) return;
          if (!d.moved) { d.moved = true; setAnim(false); }
          const dt = Math.max(1, e.timeStamp - d.lt);
          d.v = 0.6 * d.v + 0.4 * (((e.clientX - d.lx) * 0.35) / dt);
          d.lx = e.clientX; d.lt = e.timeStamp;
          setAngle(d.a + (e.clientX - d.x) * 0.35);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={release}
      >
        <div className={cn("absolute top-1/2 left-1/2 h-0 w-0 [transform-style:preserve-3d] motion-reduce:transition-none", anim && "transition-transform duration-1000 ease-[cubic-bezier(.16,.84,.3,1)]")} style={{ transform: `translateZ(-300px) rotateX(-7deg) rotateY(${angle}deg)` }}>
          {items.map((it, i) => (
            <button
              key={it.sign}
              id={`ring-${it.sign}`}
              role="option"
              aria-selected={i === front}
              type="button"
              onClick={() => { if (dragged.current) { dragged.current = false; return; } setAnim(true); setAngle(-i * step + Math.round((angle + i * step) / 360) * 360); }}
              className={cn("absolute -top-[95px] -left-[62px] flex h-[190px] w-[124px] flex-col items-center justify-center gap-2 rounded-2xl border bg-white/[0.06] p-3 backdrop-blur-sm transition-[border-color,box-shadow] duration-500 [backface-visibility:hidden] sm:-top-[110px] sm:-left-[72px] sm:h-[220px] sm:w-[144px]", i === front ? "border-[#C6A15B] shadow-[0_0_40px_-8px_rgba(198,161,91,.6)]" : "border-white/15")}
              style={{ transform: `rotateY(${i * step}deg) translateZ(${ready ? 300 : 90}px)`, opacity: ready ? 1 : 0, transition: "transform 1.2s cubic-bezier(.2,.8,.2,1), opacity .9s, border-color .5s, box-shadow .5s", transitionDelay: ready ? `${Math.min(i, n - i) * 45}ms` : "0ms" }}
            >
              {/* Glass sheen */}
              <span aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl bg-[linear-gradient(135deg,rgba(255,255,255,.18),transparent_40%,transparent_70%,rgba(198,161,91,.18))]" />
              {it.emblem ? <span className="relative h-20 w-20 overflow-hidden rounded-full ring-1 ring-[#C6A15B]/50 sm:h-24 sm:w-24"><Image src={it.emblem} alt="" fill sizes="96px" className="object-cover" /></span> : <span className="h-20 w-20 rounded-full" style={{ background: `radial-gradient(circle at 35% 35%, ${it.palette[1]}, ${it.palette[0]})` }} />}
              <span className="relative font-display text-lg leading-tight">{it.name}</span>
              <span className="relative text-[11px] tracking-[0.11em] text-[#E6CB91] uppercase">{it.archetype}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-hidden className="pointer-events-none mx-auto -mt-2 h-6 w-[70%] max-w-xl rounded-[50%] blur-xl transition-colors duration-700" style={{ background: `${cur.palette[0]}66` }} />
      <div className="relative mt-4 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label={labels.prev} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:border-[#C6A15B]">‹</button>
        <p className="text-[11px] tracking-[0.16em] text-white/45 uppercase">{labels.hint}</p>
        <button type="button" onClick={() => go(1)} aria-label={labels.next} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:border-[#C6A15B]">›</button>
      </div>
      {/* The sign in front */}
      <div key={cur.sign} className="relative mx-auto mt-8 grid max-w-4xl animate-[hov-fade-in_.5s_both] gap-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7 md:grid-cols-[1fr_1.2fr]">
        <div className="min-w-0 space-y-4">
          <p className="font-display text-3xl leading-none">{cur.name}</p>
          <div>
            <p className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{labels.colours}</p>
            <div className="mt-2 flex gap-2">{cur.palette.map((c) => <span key={c} className="h-8 w-8 rounded-full ring-1 ring-white/20" style={{ background: c }} />)}</div>
          </div>
          <div><p className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{labels.fabrics}</p><p className="mt-1 text-sm text-white/85">{cur.fabrics}</p></div>
          <div><p className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{labels.signature}</p><p className="mt-1 text-sm text-white/85">{cur.signature}</p></div>
          <Link href={`/venus/${cur.sign}`} className="inline-flex min-h-10 items-center rounded-full border border-[#C6A15B]/60 px-5 text-[11px] tracking-[0.18em] text-[#E6CB91] uppercase hover:bg-[#C6A15B] hover:text-[#0C0B0D]">{labels.open} →</Link>
        </div>
        {cur.pieces.length > 0 && (
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.18em] text-white/50 uppercase">{labels.pieces}</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {cur.pieces.map((p) => (
                <Link key={p.slug} href={`/shop/${p.slug}`} className="group block min-w-0">
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-lg bg-white/5">{p.image && <Image src={p.image} alt={p.title} fill sizes="160px" className="object-cover transition-transform duration-700 group-hover:scale-105" />}</span>
                  <span className="mt-1.5 block truncate text-xs text-white/75">{p.title}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
