"use client";
import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { Mark } from "@/components/brand/Logo";
import { Icon, type IconName } from "@/components/icons/Icon";

/** An oracle card that tilts toward the pointer and catches a moving sheen, like foil under light. */
export function OracleCard({ image, title, numeral, icon }: { image: StaticImageData | string; title: string; numeral: string; icon: IconName }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1100px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
    el.style.setProperty("--sx", `${(x + 0.5) * 100}%`);
    el.style.setProperty("--sy", `${(y + 0.5) * 100}%`);
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      className="relative aspect-[2/3] w-full max-w-[360px] overflow-hidden border border-[#C9A46A]/40 bg-[#0C0B0D] shadow-[0_50px_100px_-30px_rgba(0,0,0,.9)] transition-transform duration-500 ease-out will-change-transform"
      data-reveal
    >
      <Image src={image} alt="" fill placeholder={typeof image === "string" ? "empty" : "blur"} sizes="360px" className="object-cover" />
      <div
        className="pointer-events-none absolute inset-0 opacity-70 mix-blend-soft-light"
        style={{ background: "radial-gradient(circle at var(--sx,50%) var(--sy,30%), rgba(255,240,210,.55), transparent 45%)" }}
      />
      <div className="absolute inset-3 border border-[#C9A46A]/30" />
      <div className="absolute inset-x-0 top-5 flex justify-center font-mono text-[11px] tracking-[0.3em] text-[#C9A46A]">{numeral}</div>
      <div className="absolute inset-x-0 bottom-5 flex flex-col items-center gap-2 text-[#EDE6DA]">
        <Icon name={icon} className="h-5 w-5 text-[#C9A46A]" />
        <p className="font-display text-2xl tracking-[0.2em] uppercase">{title}</p>
        <Mark className="h-5 w-5 text-[#C9A46A]/70" />
      </div>
    </div>
  );
}
