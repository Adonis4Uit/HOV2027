"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Link } from "@/i18n/navigation";

/** The twelve looks as a horizontal strip: drag with the mouse, swipe on touch, snap on each look. */
export function LooksStrip({ looks, signs, archetypes, drag }: { looks: Record<Sign, StaticImageData>; signs: Record<Sign, string>; archetypes: Record<Sign, string>; drag: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef({ down: false, x: 0, left: 0, moved: false });
  return (
    <div className="relative mt-14">
      <div
        ref={ref}
        data-lenis-prevent
        data-cursor={drag}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          state.current = { down: true, x: e.clientX, left: ref.current.scrollLeft, moved: false };
          ref.current.style.scrollSnapType = "none";
        }}
        onPointerMove={(e) => {
          const s = state.current;
          if (!s.down || !ref.current) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 4) s.moved = true;
          ref.current.scrollLeft = s.left - dx;
        }}
        onPointerUp={() => {
          state.current.down = false;
          if (ref.current) ref.current.style.scrollSnapType = "";
        }}
        onPointerLeave={() => {
          state.current.down = false;
          if (ref.current) ref.current.style.scrollSnapType = "";
        }}
        onClickCapture={(e) => {
          if (state.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            state.current.moved = false;
          }
        }}
        className="flex snap-x snap-mandatory gap-4 scroll-px-6 overflow-x-auto px-6 pb-6 [scrollbar-width:none] select-none md:gap-6"
      >
        {(Object.keys(looks) as Sign[]).map((s, i) => (
          <Link key={s} href={`/venus/${s}`} draggable={false} className="group relative aspect-[4/5] w-[68vw] shrink-0 snap-start overflow-hidden bg-[#0C0B0D] sm:w-[42vw] md:w-[26vw] lg:w-[21vw]">
            <Image src={looks[s]} alt="" fill draggable={false} sizes="(min-width: 1024px) 21vw, 68vw" className="object-cover transition-transform duration-[1600ms] ease-[var(--hov-ease)] group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <span className="absolute top-3 left-3 font-mono text-[11px] tracking-[0.16em] text-white/70">{String(i + 1).padStart(2, "0")}</span>
            <Icon name={ZODIAC_ICONS[s]} className="absolute top-3 right-3 h-5 w-5 text-[#C9A46A]" />
            <span className="absolute inset-x-4 bottom-4 text-white">
              <span className="block font-display text-3xl leading-none group-hover:italic">{signs[s]}</span>
              <span className="mt-1 block text-[11px] tracking-[0.19em] text-white/70 uppercase">{archetypes[s]}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
