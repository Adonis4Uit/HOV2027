"use client";
// Idea 3D n. 6 (approved 21/12): the wardrobe of the signs. A 3D wardrobe whose doors open when it comes into view (or
// on a tap); inside, the pieces of this Venus sign hang on a gold rail, sway gently and turn round on a tap to show
// their name, price and fabric. Still for «reduced motion» (the doors are simply open).
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

type Piece = { slug: string; title: string; price: string; fabric?: string; image?: string | StaticImageData | null };

export function SignWardrobe({ pieces, labels, accent = "#C6A15B", className }: { pieces: Piece[]; labels: { title: string; open: string; close: string; turn: string; view: string }; accent?: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [turned, setTurned] = useState<string | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setOpen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setTimeout(() => setOpen(true), 350); io.disconnect(); } }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const list = pieces.slice(0, 6);
  if (!list.length) return null;
  const door = "absolute inset-y-0 w-1/2 border border-[#C6A15B]/50 bg-[linear-gradient(160deg,#2A1A26,#120B10)] shadow-[inset_0_0_40px_rgba(0,0,0,.6)] transition-transform duration-[1400ms] ease-[cubic-bezier(.3,.9,.3,1)] [backface-visibility:hidden] motion-reduce:transition-none";
  return (
    <section ref={box} className={cn("relative", className)} aria-label={labels.title}>
      <div className="relative mx-auto max-w-5xl [perspective:1600px]">
        {/* The inside */}
        <div className="relative overflow-hidden rounded-t-[40px] rounded-b-xl border border-[#C6A15B]/40 bg-[radial-gradient(80%_60%_at_50%_0%,#3A2431,#0C0B0D)] px-4 pt-12 pb-8 sm:px-8">
          <div aria-hidden className="absolute inset-x-6 top-9 h-1.5 rounded-full shadow-[0_2px_8px_rgba(0,0,0,.6)]" style={{ background: `linear-gradient(90deg, ${accent}, #F3D58A, ${accent})` }} />
          {/* The lamp turns on when the doors open */}
          <div aria-hidden className={cn("pointer-events-none absolute inset-0 bg-[radial-gradient(55%_70%_at_50%_0%,rgba(255,222,160,.34),transparent_75%)] transition-opacity delay-500 duration-[1600ms] motion-reduce:transition-none", open ? "opacity-100" : "opacity-0")} />
          <div className="relative flex flex-wrap justify-center gap-x-4 gap-y-8">
            {list.map((p, i) => (
              <div key={p.slug} className={cn("flex w-[calc(50%-0.5rem)] flex-col items-center [perspective:800px]", list.length > 4 ? "sm:w-[calc(33.33%-0.75rem)] lg:w-[calc(16.66%-0.85rem)]" : "sm:w-[190px]")}>
                <span aria-hidden className="h-6 w-px bg-[#C6A15B]/70" />
                {/* Front and back are two separate faces: the link on the back is never inside a button. */}
                <div className={cn("relative aspect-[3/4] w-full origin-top [transform-style:preserve-3d]", open && turned !== p.slug && "motion-safe:animate-[hov-sway_7s_ease-in-out_infinite]")} style={{ animationDelay: `${i * 0.6}s` }}>
                  <div className="absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none" style={{ transform: turned === p.slug ? "rotateY(180deg)" : "none" }}>
                    <button type="button" onClick={() => setTurned(p.slug)} aria-label={`${labels.turn}: ${p.title}`} tabIndex={turned === p.slug ? -1 : 0} className="absolute inset-0 overflow-hidden rounded-lg bg-white/5 shadow-[0_18px_30px_-16px_rgba(0,0,0,.8)] [backface-visibility:hidden]">
                      {p.image && <Image src={p.image} alt={p.title} fill sizes="(min-width: 640px) 200px, 45vw" className="object-cover" />}
                    </button>
                    <div inert={turned !== p.slug} className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-lg border border-[#C6A15B]/50 bg-[#141015] p-3 text-center text-[#EDE6DA] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <button type="button" onClick={() => setTurned(null)} aria-label={`${labels.turn}: ${p.title}`} className="absolute inset-0 rounded-lg" />
                      <span className="pointer-events-none relative line-clamp-3 font-display text-base leading-tight">{p.title}</span>
                      {p.fabric && <span className="pointer-events-none relative line-clamp-2 text-[10px] tracking-[0.12em] text-white/60 uppercase">{p.fabric}</span>}
                      <span className="pointer-events-none relative text-sm text-[#E6CB91]">{p.price}</span>
                      <Link href={`/shop/${p.slug}`} className="relative mt-1 inline-flex min-h-9 items-center rounded-full border border-[#C6A15B]/60 px-4 text-[10px] tracking-[0.18em] text-[#E6CB91] uppercase hover:bg-[#C6A15B] hover:text-[#0C0B0D]">{labels.view} →</Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* The doors, hinged on the outer sides */}
        <div aria-hidden={open} className={cn("pointer-events-none absolute inset-0 [transform-style:preserve-3d]", !open && "pointer-events-auto")}>
          <div className={cn(door, "left-0 origin-left rounded-tl-[40px] rounded-bl-xl")} style={{ transform: open ? "rotateY(-108deg)" : "none" }}>
            <span className="absolute top-1/2 right-3 h-16 w-1.5 -translate-y-1/2 rounded-full bg-[#C6A15B]" />
            <span className="absolute inset-5 rounded-tl-[30px] border border-[#C6A15B]/25" />
          </div>
          <div className={cn(door, "right-0 origin-right rounded-tr-[40px] rounded-br-xl")} style={{ transform: open ? "rotateY(108deg)" : "none" }}>
            <span className="absolute top-1/2 left-3 h-16 w-1.5 -translate-y-1/2 rounded-full bg-[#C6A15B]" />
            <span className="absolute inset-5 rounded-tr-[30px] border border-[#C6A15B]/25" />
          </div>
          {!open && <button type="button" onClick={() => setOpen(true)} className="pointer-events-auto absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#C6A15B] bg-black/50 px-5 py-2.5 text-[10px] tracking-[0.24em] text-[#E6CB91] uppercase backdrop-blur">{labels.open}</button>}
        </div>
      </div>
      {open && <button type="button" onClick={() => { setOpen(false); setTurned(null); }} className="mx-auto mt-4 block text-[10px] tracking-[0.22em] text-muted uppercase hover:text-gold">{labels.close}</button>}
    </section>
  );
}
