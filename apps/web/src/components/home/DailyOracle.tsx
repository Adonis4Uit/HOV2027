"use client";
import type { Sign } from "@hov/astro/zodiac";
import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { Mark } from "@/components/brand/Logo";
import { Icon, ZODIAC_ICONS } from "@/components/icons/Icon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/**
 * Card of the day: the back shows the mini logo; a tap turns it over (3D flip) to the day's card.
 * "Draw another" shuffles to a different sign and flips again.
 */
export function DailyOracle({
  cards,
  daily,
  signs,
  signsIn,
  archetypes,
  t,
}: {
  cards: Record<Sign, StaticImageData>;
  daily: Sign;
  signs: Record<Sign, string>;
  signsIn: Record<Sign, string>;
  archetypes: Record<Sign, string>;
  t: { kicker: string; title: string; lead: string; draw: string; again: string; shop: string };
}) {
  const all = Object.keys(cards) as Sign[];
  const [sign, setSign] = useState<Sign>(daily);
  const [open, setOpen] = useState(false);
  const [spin, setSpin] = useState(0);

  function draw() {
    if (!open) return setOpen(true);
    setOpen(false);
    setTimeout(() => {
      const others = all.filter((s) => s !== sign);
      setSign(others[Math.floor(Math.random() * others.length)]!);
      setSpin((n) => n + 1);
      setOpen(true);
    }, 650);
  }

  return (
    <section className="relative mt-32 overflow-hidden bg-[#0C0B0D] text-[#EDE6DA]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_50%,rgba(94,63,82,.45),transparent_60%)]" />
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-12 items-center gap-x-6 gap-y-14 hov-x py-24 md:py-32">
        <div className="col-span-12 md:col-span-5">
          <p className="text-[11px] tracking-[0.32em] text-[#C9A46A] uppercase">{t.kicker}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,5.4vw,5rem)] leading-[0.95]" data-reveal="mask">{t.title}</h2>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#EDE6DA]/70">{t.lead}</p>
          <div className={cn("mt-10 transition-opacity duration-700", open ? "opacity-100" : "opacity-0")} aria-live="polite">
            <p className="font-display text-4xl italic">{archetypes[sign]}</p>
            <p className="mt-2 flex items-center gap-2 text-[11px] tracking-[0.28em] text-[#EDE6DA]/60 uppercase">
              <Icon name={ZODIAC_ICONS[sign]} className="h-4 w-4 text-[#C9A46A]" /> {signs[sign]}
            </p>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={draw}
              data-magnetic
              className="inline-flex h-12 items-center gap-3 bg-[#EDE6DA] px-8 text-[11px] font-medium tracking-[0.28em] text-[#0C0B0D] uppercase transition-colors duration-500 hover:bg-[#C9A46A]"
            >
              <Icon name="star" className="h-4 w-4" />
              {open ? t.again : t.draw}
            </button>
            {open && (
              <Button href={`/shop?venus=${sign}`} variant="link" className="border-[#C9A46A] text-[#EDE6DA]">
                {t.shop.replace("{sign}", signsIn[sign])} <span aria-hidden>→</span>
              </Button>
            )}
          </div>
        </div>

        <div className="col-span-12 flex justify-center md:col-span-6 md:col-start-7 [perspective:1400px]">
          <button
            type="button"
            onClick={draw}
            aria-label={open ? t.again : t.draw}
            className="relative aspect-[2/3] w-[72%] max-w-[360px] transition-transform duration-[900ms] ease-[var(--hov-ease)] [transform-style:preserve-3d] hover:-translate-y-2"
            style={{ transform: `rotateY(${open ? 180 : 0}deg)` }}
          >
            {/* Back */}
            <span className="absolute inset-0 grid place-items-center border border-[#C9A46A]/50 bg-[radial-gradient(ellipse_at_50%_40%,#3b2734,#0C0B0D_75%)] [backface-visibility:hidden]">
              <span className="absolute inset-3 border border-[#C9A46A]/25" />
              <span className="absolute inset-6 rounded-t-full border border-[#C9A46A]/20" />
              <Mark className="h-24 w-24 text-[#C9A46A]" />
            </span>
            {/* Front */}
            <span key={spin} className="absolute inset-0 overflow-hidden border border-[#C9A46A]/50 bg-[#0C0B0D] [backface-visibility:hidden] [transform:rotateY(180deg)]">
              <Image src={cards[sign]} alt="" fill sizes="360px" className="object-cover" />
              <span className="absolute inset-3 border border-[#C9A46A]/30" />
              <span className="absolute inset-x-0 top-5 text-center font-mono text-[11px] tracking-[0.3em] text-[#C9A46A]">
                {NUMERALS[all.indexOf(sign)]}
              </span>
              <span className="absolute inset-x-0 bottom-5 text-center font-display text-2xl tracking-[0.2em] text-[#EDE6DA] uppercase">{signs[sign]}</span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
