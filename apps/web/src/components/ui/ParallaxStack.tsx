"use client";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef } from "react";

/** Three photos floating at different depths; they follow the pointer (desktop) and the scroll. */
export function ParallaxStack({ images }: { images: (StaticImageData | string)[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layers = Array.from(el.querySelectorAll<HTMLElement>("[data-depth]"));
    let mx = 0, my = 0, raf = 0;
    const draw = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const sy = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      for (const l of layers) {
        const d = Number(l.dataset.depth);
        l.style.transform = `translate3d(${mx * d * 30}px, ${my * d * 24 + sy * d * -60}px, 0) rotate(${l.dataset.rot}deg)`;
      }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const move = (e: PointerEvent) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; ask(); };
    addEventListener("pointermove", move);
    addEventListener("scroll", ask, { passive: true });
    draw();
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", ask); cancelAnimationFrame(raf); };
  }, []);
  const spots = [
    { cls: "left-[4%] top-[8%] w-[46%]", depth: 1.4, rot: -5 },
    { cls: "right-[2%] top-[2%] w-[40%]", depth: 0.7, rot: 4 },
    { cls: "left-[28%] bottom-[0%] w-[44%]", depth: 1, rot: 1 },
  ];
  return (
    <div ref={root} className="relative aspect-square w-full" aria-hidden>
      {images.slice(0, 3).map((src, i) => (
        <div key={i} data-depth={spots[i]!.depth} data-rot={spots[i]!.rot} className={`absolute aspect-[3/4] overflow-hidden shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] ring-1 ring-[#C9A46A]/30 transition-transform duration-700 ease-out ${spots[i]!.cls}`} style={{ transform: `rotate(${spots[i]!.rot}deg)` }}>
          <Image src={src} alt="" fill sizes="(min-width: 1024px) 22vw, 45vw" placeholder={typeof src === "string" ? "empty" : "blur"} className="object-cover" />
        </div>
      ))}
    </div>
  );
}
