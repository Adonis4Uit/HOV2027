"use client";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { Icon, type IconName } from "@/components/icons/Icon";
import { cn } from "@/lib/cn";

/**
 * The house rules as cards that turn: tap (phones) or hover (desktop). A small "turn" badge and a gentle
 * idle sway show that they move; the front carries a pale picture fading in from the right.
 */
export function FlipValues({ values, icons, images, hint }: { values: { title: string; text: string }[]; icons: IconName[]; images: (StaticImageData | string)[]; hint: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
      {values.map((v, i) => {
        const on = open === i;
        return (
          <button key={v.title} type="button" onClick={() => setOpen(on ? null : i)} aria-pressed={on} className="group h-72 text-left [perspective:1200px]" style={{ ["--i" as string]: i }}>
            <span
              className={cn(
                "relative block h-full w-full transition-transform duration-700 ease-[var(--hov-ease)] [transform-style:preserve-3d] [@media(hover:hover)]:group-hover:[transform:rotateY(180deg)] [@media(hover:hover)]:group-hover:[animation:none]",
                on ? "[transform:rotateY(180deg)]" : "hov-sway",
              )}
              style={{ animationDelay: `${1.2 + i * 1.4}s` }}
            >
              <span className="absolute inset-0 flex flex-col justify-between overflow-hidden border border-hairline bg-bg p-7 [backface-visibility:hidden]">
                <span aria-hidden className="absolute inset-y-0 right-0 w-3/4 [mask-image:linear-gradient(to_left,#000_10%,transparent)]">
                  <Image src={images[i % images.length]!} alt="" fill sizes="300px" className="object-cover opacity-30 saturate-[.7]" />
                </span>
                <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-bg via-bg/80 to-transparent" />
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-gold/50 bg-bg/70 text-gold"><Icon name={icons[i % icons.length]!} className="h-5 w-5" /></span>
                <span className="relative block">
                  <span className="block font-mono text-[11px] tracking-[0.19em] text-muted">0{i + 1}</span>
                  <span className="mt-2 block font-display text-3xl leading-tight">{v.title}</span>
                </span>
                <span className="absolute right-4 bottom-4 flex items-center gap-1.5 rounded-full border border-gold/40 bg-bg/85 px-3 py-1.5 text-[11px] tracking-[0.11em] text-gold uppercase backdrop-blur">
                  <span className="inline-block animate-[hov-spin_4s_linear_infinite]">↻</span> {hint}
                </span>
              </span>
              <span className="absolute inset-0 flex items-center overflow-hidden bg-[#0C0B0D] p-7 text-[#EDE6DA] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span aria-hidden className="absolute -right-16 -bottom-16 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(201,164,106,.28),transparent_65%)]" />
                <span className="relative font-display text-2xl leading-snug italic">{v.text}</span>
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
