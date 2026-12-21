"use client";
// 3D idea 39: a tapestry that unrolls from its rod when it comes into view and tells the story of the Venus sign.
import Image, { type StaticImageData } from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export function SignTapestry({ name, emblem, palette, story, rows, labels: t, className }: { name: string; emblem?: string | StaticImageData | null; palette: readonly string[]; story: string; rows: { k: string; v: string }[]; labels: { kicker: string; roll: string; unroll: string }; className?: string }) {
  const [open, setOpen] = useState(false);
  const [h, setH] = useState(0);
  const box = useRef<HTMLDivElement>(null), cloth = useRef<HTMLDivElement>(null);
  const id = useId().replace(/:/g, "");
  useEffect(() => {
    const el = cloth.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(el.offsetHeight));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setOpen(true); io.disconnect(); } }, { threshold: 0.35 });
    if (box.current) io.observe(box.current);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  const [a, b, c] = [palette[0] ?? "#6E2340", palette[1] ?? "#C6A15B", palette[2] ?? "#F3E2B8"];
  const move = "transition-[clip-path,transform,height] duration-[2200ms] ease-[cubic-bezier(.45,.05,.2,1)] motion-reduce:transition-none";
  const shown = open ? h : 74;
  return (
    <section ref={box} className={cn("relative mx-auto max-w-[620px] px-4 [perspective:1400px]", className)}>
      {/* The upper rod */}
      <div aria-hidden className="relative z-10 mx-[-10px] h-4 rounded-full bg-[linear-gradient(#f3e2b8,#a07b3c_55%,#5a4322)] shadow-[0_8px_18px_rgba(0,0,0,.35)]"><span className="absolute top-1/2 -left-2 h-7 w-7 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#b98a3e_55%,#5a4322)]" /><span className="absolute top-1/2 -right-2 h-7 w-7 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#b98a3e_55%,#5a4322)]" /></div>
      <div style={{ height: h ? shown + 34 : undefined }} className={cn("relative", move)}>
        <div ref={cloth} className={cn("relative origin-top text-[#2A1A14]", move)} style={{ clipPath: `inset(0 0 ${h ? h - shown : 0}px 0)`, transform: open ? "rotateX(0deg)" : "rotateX(-8deg)" }}>
          {/* The weave: threads of the sign's colours over linen. */}
          <svg aria-hidden className="absolute inset-0 h-full w-full"><defs>
            <pattern id={`w${id}`} width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#EADFC8" /><path d="M0 1.5h3M3 4.5h3" stroke="#D3C29F" strokeWidth="2.4" /><path d="M1.5 3v3M4.5 0v3" stroke="#F6EEDC" strokeWidth="2.4" /></pattern>
            <pattern id={`b${id}`} width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill={a} /><path d="M12 2l10 10-10 10L2 12z" fill={b} /><path d="M12 7l5 5-5 5-5-5z" fill={c} /></pattern>
          </defs><rect width="100%" height="100%" fill={`url(#w${id})`} /></svg>
          <div aria-hidden className="absolute inset-y-0 left-0 w-6" style={{ background: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><rect width='24' height='24' fill='${a}'/><path d='M12 2l10 10-10 10L2 12z' fill='${b}'/><path d='M12 7l5 5-5 5-5-5z' fill='${c}'/></svg>`)}")` }} />
          <div aria-hidden className="absolute inset-y-0 right-0 w-6" style={{ background: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'><rect width='24' height='24' fill='${a}'/><path d='M12 2l10 10-10 10L2 12z' fill='${b}'/><path d='M12 7l5 5-5 5-5-5z' fill='${c}'/></svg>`)}")` }} />
          {/* Soft folds that catch the light. */}
          <div aria-hidden className="absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.16)_0_40px,rgba(60,30,10,.10)_90px,rgba(255,255,255,.16)_140px)]" />
          <div className="relative px-10 pt-7 pb-10 text-center sm:px-16">
            <p className="text-[11px] tracking-[0.22em] uppercase" style={{ color: "#6B4A1E" }}>{t.kicker}</p>
            {emblem && <div className="relative mx-auto mt-5 aspect-square w-40 sm:w-52"><Image src={emblem} alt="" fill sizes="210px" className="object-contain [filter:drop-shadow(0_6px_10px_rgba(60,30,10,.35))]" /></div>}
            <h2 className="mt-5 font-display text-[clamp(2.2rem,6vw,3.4rem)] leading-none">{name}</h2>
            <p className="mx-auto mt-5 max-w-md font-display text-[1.2rem] leading-relaxed">{story}</p>
            <div aria-hidden className="mx-auto mt-7 flex h-3 max-w-[220px] overflow-hidden rounded-full ring-1 ring-black/15">{palette.map((x) => <span key={x} className="flex-1" style={{ background: x }} />)}</div>
            <dl className="mt-7 space-y-4 text-[15px] leading-relaxed">{rows.map((r) => <div key={r.k}><dt className="text-[11px] tracking-[0.14em] text-[#6B4A1E]">{r.k}</dt><dd className="mt-0.5">{r.v}</dd></div>)}</dl>
          </div>
        </div>
        {/* The roll that goes down as the cloth opens, with the fringe under it. */}
        <div aria-hidden className={cn("absolute inset-x-[-6px] top-0", move)} style={{ transform: `translateY(${shown - 8}px)` }}>
          <div className="h-5 rounded-full shadow-[0_10px_20px_rgba(0,0,0,.35)]" style={{ background: `linear-gradient(${a}, ${a} 30%, ${b} 46%, ${a} 60%, #1c0f0a)`, height: open ? 14 : 30 }} />
          <div className="mx-2 h-5 bg-[repeating-linear-gradient(90deg,#c9a46a_0_2px,transparent_2px_5px)] [mask-image:linear-gradient(#000,#000_60%,transparent)]" />
        </div>
      </div>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="mx-auto mt-6 flex min-h-11 items-center rounded-full border border-hairline px-5 text-xs hover:border-gold">{open ? t.roll : t.unroll}</button>
    </section>
  );
}
