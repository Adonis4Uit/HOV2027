"use client";
// 3D idea 39: a tapestry that unrolls from its rod when it comes into view and tells the story of the Venus sign.
import Image, { type StaticImageData } from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export function SignTapestry({ name, emblem, palette, story, rows, labels: t, className }: { name: string; emblem?: string | StaticImageData | null; palette: readonly string[]; story: string; rows: { k: string; v: string }[]; labels: { kicker: string; roll: string; unroll: string }; className?: string }) {
  // «wait»: rolled up, before it is met (its room is already there, so the page does not jump) · «open» · «shut»: rolled up by hand.
  const [phase, setPhase] = useState<"wait" | "open" | "shut">("wait");
  const [h, setH] = useState(0);
  const box = useRef<HTMLDivElement>(null), cloth = useRef<HTMLDivElement>(null), pane = useRef<HTMLDivElement>(null), roll = useRef<HTMLDivElement>(null), skin = useRef<HTMLSpanElement>(null), curl = useRef<HTMLDivElement>(null);
  const now = useRef(0), raf = useRef(0), high = useRef(0);
  const id = useId().replace(/:/g, "");
  /** Everything follows one number: how much cloth is out (0 to 1). Only movements, so it runs smoothly on a phone. */
  const put = (k: number) => {
    now.current = k;
    const H = high.current, out = Math.max(26, H * k), left = 1 - k;
    // The roll gets thinner as the cloth leaves it, and turns by the length that has come out.
    const d = 2 * Math.sqrt(10 * 10 + left * 560);
    if (pane.current) pane.current.style.transform = `translate3d(0,${out - H}px,0)`;
    if (cloth.current) cloth.current.style.transform = `translate3d(0,${H - out}px,0)`;
    if (roll.current) roll.current.style.transform = `translate3d(0,${out - d / 2}px,0)`;
    if (skin.current) { skin.current.style.height = `${d}px`; skin.current.style.backgroundPositionY = `0px, ${out * 0.9}px`; }
    if (curl.current) curl.current.style.opacity = String(Math.min(1, left * 6 + 0.25));
  };
  const go = (to: number, ms: number) => {
    cancelAnimationFrame(raf.current);
    const from = now.current, t0 = performance.now();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return put(to);
    const step = (t: number) => {
      const x = Math.min(1, (t - t0) / ms), e = x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
      // At the end of the way down the weight of the rod makes the cloth give a little, then it hangs still.
      const swing = to > from && x > 0.86 ? Math.sin((x - 0.86) / 0.14 * Math.PI) * 0.006 : 0;
      put(from + (to - from) * e + swing);
      if (x < 1) raf.current = requestAnimationFrame(step); else put(to);
    };
    raf.current = requestAnimationFrame(step);
  };
  useEffect(() => {
    const el = cloth.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { high.current = el.offsetHeight; setH(el.offsetHeight); put(now.current); });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); setPhase("open"); go(1, 2100); } }, { rootMargin: "0px 0px -32% 0px" });
    if (box.current) io.observe(box.current);
    return () => { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const open = phase === "open";
  const turn = () => {
    if (open) {
      setPhase("shut"); go(0, 1300);
      // The eye goes up with the roll: at the end the rod is in view, not hidden above the page.
      const top = box.current?.getBoundingClientRect().top ?? 0;
      if (top < 150) window.scrollTo({ top: Math.max(0, scrollY + top - 190), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    setPhase("open"); go(1, 1900);
  };
  const [a, b, c] = [palette[0] ?? "#6E2340", palette[1] ?? "#C6A15B", palette[2] ?? "#F3E2B8"];
  return (
    <section className={cn("relative mx-auto max-w-[620px] px-4", className)}>
      {/* The upper rod */}
      <div aria-hidden className="relative z-10 mx-[-10px] h-4 rounded-full bg-[linear-gradient(#f3e2b8,#a07b3c_55%,#5a4322)] shadow-[0_8px_18px_rgba(0,0,0,.35)]"><span className="absolute top-1/2 -left-2 h-7 w-7 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#b98a3e_55%,#5a4322)]" /><span className="absolute top-1/2 -right-2 h-7 w-7 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff3d0,#b98a3e_55%,#5a4322)]" /></div>
      {/* Rolled up by hand, it gives its room back to the page, once the roll is at the top. */}
      <div ref={box} className="relative transition-[height] duration-500 ease-out motion-reduce:transition-none" style={{ height: h ? (phase === "shut" ? 78 : h + 34) : undefined, transitionDelay: phase === "shut" ? "1.1s" : "0s" }}>
        <div ref={pane} className="pointer-events-none overflow-hidden will-change-transform">
        <div ref={cloth} className="relative text-[#2A1A14] will-change-transform">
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
        </div>
        {/* The roll that goes down as the cloth comes out: it turns, it gets thinner, the fringe hangs under it. */}
        <div ref={roll} aria-hidden className="absolute inset-x-[-8px] top-0 will-change-transform">
          <div ref={curl} className="absolute inset-x-2 bottom-full h-16 bg-[linear-gradient(transparent,rgba(40,20,8,.34))]" />
          <span ref={skin} className="relative block rounded-[10px] shadow-[0_16px_26px_-4px_rgba(0,0,0,.45)]" style={{ height: 50, background: `linear-gradient(rgba(20,8,4,.62), rgba(255,255,255,.34) 26%, rgba(255,255,255,.05) 48%, rgba(20,8,4,.7)), repeating-linear-gradient(${a} 0 9px, ${b} 9px 13px, ${a} 13px 22px, ${c} 22px 24px)` }}>
            {["-left-2", "-right-2"].map((x) => <span key={x} className={cn("absolute top-1/2 h-7 w-4 -translate-y-1/2 rounded-full bg-[linear-gradient(90deg,#8a6128,#fff0c2_45%,#8a6128)] shadow-[0_2px_6px_rgba(0,0,0,.4)]", x)} />)}
          </span>
          <div className="mx-3 h-6 bg-[repeating-linear-gradient(90deg,#c9a46a_0_2px,transparent_2px_5px)] [mask-image:linear-gradient(#000,#000_60%,transparent)]" />
        </div>
      </div>
      {/* A little roll that shows what the button does: its arrow goes up to close, down to open. */}
      <button type="button" aria-expanded={open} onClick={turn} data-open={open ? "" : undefined} className="hov-rollbtn group mx-auto mt-9 flex flex-col items-center gap-2 text-[16px]">
        <svg viewBox="0 0 72 72" aria-hidden className="h-[74px] w-[74px] rounded-full border border-gold/60 bg-surface shadow-[0_12px_26px_-14px_rgba(90,50,20,.7)] transition-transform duration-300 group-hover:scale-105 group-active:scale-95">
          <rect x="17" y="15" width="38" height="5" rx="2.5" fill="#B98A3E" />
          <g className="hov-rollbtn__cloth"><rect x="20" y="20" width="32" height="32" fill="#F1E6CF" stroke="#D3C29F" /><path d="M25 27h22M25 33h22M25 39h22" stroke={a} strokeWidth="2" opacity=".45" /></g>
          <g className="hov-rollbtn__roll"><rect x="16" y="47" width="40" height="9" rx="4.5" fill={a} /><rect x="16" y="50" width="40" height="2.4" fill={b} /></g>
          <path className="hov-rollbtn__arrow" d="M36 44V28M29 35l7-7 7 7" fill="none" stroke="#7A2338" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="border-b border-gold/60 pb-0.5">{open ? t.roll : t.unroll}</span>
      </button>
    </section>
  );
}
