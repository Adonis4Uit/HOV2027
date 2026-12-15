"use client";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

/** Five cards that sit in a stack and open into a fan when they come into view, then sway with the pointer. */
export function CardFan({ cards }: { cards: { src: StaticImageData | string; alt: string }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [tilt, setTilt] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setOpen(true), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const mid = (cards.length - 1) / 2;
  return (
    <div
      ref={box}
      className="relative h-[330px] sm:h-[420px] md:h-[480px]"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTilt(((e.clientX - r.left) / r.width - 0.5) * 2);
      }}
      onPointerLeave={() => setTilt(0)}
      aria-hidden
    >
      {cards.map((c, i) => {
        const k = i - mid;
        const t = open
          ? `translate(-50%, -50%) translateX(calc(${k} * var(--fan-x))) translateY(${Math.abs(k) * 16}px) rotate(${k * 8 + tilt * 3}deg)`
          : `translate(-50%, -50%) rotate(${k * 1.5}deg)`;
        return (
          <div
            key={i}
            className="absolute top-1/2 left-1/2 w-[120px] transition-transform duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)] [--fan-x:52px] sm:w-[160px] sm:[--fan-x:70px] md:w-[190px]"
            style={{ transform: t, zIndex: 10 - Math.abs(Math.round(k)), transitionDelay: open ? `${Math.abs(k) * 90}ms` : "0ms" }}
          >
            <div className="group relative aspect-[2/3] overflow-hidden rounded-[8px] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-[#C6A15B]/30 transition-transform duration-500 hover:-translate-y-4">
              <Image src={c.src} alt={c.alt} fill sizes="190px" placeholder={typeof c.src === "string" ? "empty" : "blur"} className="object-cover" />
              <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:linear-gradient(115deg,transparent_35%,rgba(255,236,190,0.4)_50%,transparent_65%)]" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
